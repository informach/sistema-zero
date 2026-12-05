import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  SharedLearningSessionListSchema,
  SharedLearningSessionViewSchema,
} from '@sistemazero/core/activity-attempts'
import type { PgTransactionConfig } from 'drizzle-orm/pg-core'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

// PG/autoria/serviço/HTTP reais; a guarda é o dublê explicitamente rotulado do harness existente.
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM88: leitura parental conserva o prazo original',
  () => {
    let h: ActivityPlayerHarness
    let actor: { userId: string; sessionId: string }, profileId: string
    beforeAll(async () => {
      h = await openActivityPlayerHarness()
      const published = await h.authoring.publishedLibrary(),
        family = randomUUID()
      const first = h.child(family),
        second = h.child(family)
      actor = h.parentOf(first, second)
      profileId = first.profileId
      for (const child of [first, second])
        await h.grantLibrary(published.library.id, child.profileId)
      const variant = published.activity.publication.variants.find(
        (item) => item.audience === 'home',
      )
      if (!variant) throw new Error('Variante doméstica ausente')
      const created = await h.call(
        h.parentHeaders(actor),
        'POST',
        '/members/parents/shared-learning-sessions',
        {
          operationId: randomUUID(),
          revisionId: published.activity.revision.id,
          variantId: variant.id,
          profileIds: [first.profileId, second.profileId],
        },
      )
      expect(created.status).toBe(200)
      SharedLearningSessionViewSchema.parse(created.body)
    }, 120000)
    afterAll(async () => {
      await h?.close()
    }, 30000)
    const read = (expiry?: Date) =>
      h.call(
        {
          ...h.parentHeaders(actor),
          ...(expiry ? { 'x-auth-session-expires-at': expiry.toISOString() } : {}),
        },
        'GET',
        `/members/parents/children/${profileId}/shared-learning-sessions`,
      )

    test('lista atual projeta a dupla existente sem escrever nem trocar identidade', async () => {
      const response = await read()
      expect(response.status).toBe(200)
      const page = SharedLearningSessionListSchema.parse(response.body)
      expect(page.sessions).toHaveLength(1)
      const first = page.sessions[0]
      if (!first) throw new Error('Pair absent')
      const pair = SharedLearningSessionViewSchema.parse(first)
      expect(pair.participants.some((item) => item.profileId === profileId)).toBe(true)
    })

    test('JWT original já vencido não lê a lista embora a sessão Auth ainda esteja viva', async () => {
      const response = await read(new Date(h.now().getTime() - 1))
      expect(response.status).toBe(503)
      expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
    })

    for (const window of ['jwt', 'auth'] as const)
      test(`prazo ${window} não renova enquanto o SELECT espera`, async () => {
        const at = h.now(),
          held = Promise.withResolvers<number>(),
          release = Promise.withResolvers<void>()
        const gate = h.database.connection.sql.begin(async (tx) => {
          const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
          if (!row) throw new Error('PID ausente')
          await tx`lock table members.shared_learning_sessions in access exclusive mode`
          held.resolve(row.pid)
          await release.promise
        })
        const pid = await held.promise
        const pending = read(new Date(at.getTime() + (window === 'jwt' ? 300 : 60000)))
        try {
          const until = performance.now() + 2000
          let blocked = false
          while (performance.now() < until) {
            const [row] = await h.database.connection.sql<
              { blocked: boolean }[]
            >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
            if (row?.blocked) {
              blocked = true
              break
            }
            await new Promise<void>((resolve) => setImmediate(resolve))
          }
          expect(blocked).toBe(true)
          h.setNow(new Date(at.getTime() + (window === 'jwt' ? 400 : 1100)))
          release.resolve()
          await gate
          const response = await pending
          expect(response.status).toBe(503)
          expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
          expect(JSON.stringify(response.body).includes(actor.sessionId)).toBe(false)
        } finally {
          release.resolve()
          await Promise.allSettled([gate, pending])
          h.setNow(at)
        }
      }, 15000)

    test('última projeção da revisão não devolve dados após expirar a prova Auth', async () => {
      const at = h.now(),
        original = DrizzleActivityLibraryRepository.prototype.pinnedRevision
      const observer = spyOn(
        DrizzleActivityLibraryRepository.prototype,
        'pinnedRevision',
      ).mockImplementation(async function (
        this: DrizzleActivityLibraryRepository,
        ...args: Parameters<typeof original>
      ) {
        const value = await original.apply(this, args)
        h.setNow(new Date(at.getTime() + 1100))
        return value
      })
      try {
        const response = await read()
        expect(response.status).toBe(503)
        expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
      } finally {
        observer.mockRestore()
        h.setNow(at)
      }
    })

    test('timeout SQL real na leitura preserva finalidade parental e não grava efeitos', async () => {
      const at = h.now(),
        held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const [before] = await h.database.connection.sql<
        { count: number }[]
      >`select count(*)::int as count from members.activity_attempt_operations`
      const gate = h.database.connection.sql.begin(async (tx) => {
        const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!row) throw new Error('PID ausente')
        await tx`lock table members.shared_learning_sessions in access exclusive mode`
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise,
        pending = read(new Date(at.getTime() + 500))
      try {
        const until = performance.now() + 2000
        let blocked = false
        while (performance.now() < until) {
          const [row] = await h.database.connection.sql<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
          if (row?.blocked) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        const response = await pending
        expect(response.status).toBe(503)
        expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
        expect(JSON.stringify(response.body).includes('shared_learning_sessions')).toBe(false)
        const [after] = await h.database.connection.sql<
          { count: number }[]
        >`select count(*)::int as count from members.activity_attempt_operations`
        expect(after).toEqual(before)
      } finally {
        release.resolve()
        await Promise.allSettled([gate, pending])
      }
    }, 15000)

    test('prazo encerrado entre término da TX e retorno continua recusado', async () => {
      type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
      const at = h.now(),
        original = h.db.transaction.bind(h.db)
      let committed = false
      const afterTransaction = async <T>(
        work: (tx: Tx) => Promise<T>,
        config?: PgTransactionConfig,
      ): Promise<T> => {
        const result = await original(work, config)
        committed = true
        h.setNow(new Date(at.getTime() + 1100))
        return result
      }
      const observer = spyOn(h.db, 'transaction').mockImplementation(afterTransaction)
      try {
        const response = await read()
        expect(committed).toBe(true)
        expect(response.status).toBe(503)
        expect(response.body.error?.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
      } finally {
        observer.mockRestore()
        h.setNow(at)
      }
    })
  },
)
