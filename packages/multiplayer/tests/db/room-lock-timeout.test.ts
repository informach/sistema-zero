import { afterEach, expect } from 'bun:test'
import {
  type RoomLockTimeoutReport,
  watchRoomLockTimeouts,
} from '../../src/infrastructure/persistence/drizzle/transaction'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  roomService,
  teamActor,
} from '../helpers/room-service'
import { sqlRejection } from '../helpers/sql-error'

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((r) => r.dispose()))
})

/**
 * Falha de 30/12/2026 (MP-23, recibo `docs/qa/multiplayer/MP-23-LOCK-TIMEOUT-20261230.md`): na
 * staging, o `close` da sala esperou mais de 1,5 s pela trava do autor e respondeu 503, e os logs
 * só diziam `name="Error"`. A trava estava com uma transação de sala da mesma pessoa que não
 * terminava (no banco compartilhado, escritas de 1 a 5 s nos mesmos segundos). Aqui a transação
 * que segura a trava e não termina é a do teste (`pg_sleep`), no Postgres real: o `close` desiste
 * com 55P03 no prazo, e o serviço passa a dizer QUEM segurava, no que esperava e há quanto tempo.
 */
dbTest(
  'o close que desiste da trava do autor (55P03) registra quem a segurava e no que esperava',
  async () => {
    const r = await createMultiplayerRig()
    rigs.push(r)
    const publications = new RegisteredPublications()
    const binding = publications.register(publicationBinding())
    const rooms = roomService(r, { publications })
    const host = teamActor()
    const room = await rooms.create(host, {
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    const [row] = await r.db.sql<{ audience: string; author_profile_id: string }[]>`
      select audience, author_profile_id from multiplayer.rooms where id = ${room.roomId}`
    const authorLock = `mp.author:${row!.audience}:${row!.author_profile_id}`

    const reports: RoomLockTimeoutReport[] = []
    const stop = watchRoomLockTimeouts(r.db.orm, (report) => reports.push(report))
    try {
      // A transação que segura a trava do autor e demora (a escrita que não termina).
      const locked = Promise.withResolvers<void>()
      const holder = r.db.sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${authorLock}, 0))`
        locked.resolve()
        await tx`select pg_sleep(3)`
      })
      await locked.promise
      const startedAt = performance.now()
      const refused = await sqlRejection(
        rooms.close(host, { roomId: room.roomId, generation: room.generation }),
      )
      const waitedMs = performance.now() - startedAt
      expect(refused.code).toBe('55P03')
      expect(waitedMs).toBeGreaterThan(1_400)
      expect(waitedMs).toBeLessThan(2_900)

      // O diagnóstico chega logo depois da desistência, com a sessão que segura ainda segurando.
      const deadline = performance.now() + 1_000
      while (!reports.length && performance.now() < deadline) await Bun.sleep(20)
      expect(reports.length).toBe(1)
      const report = reports[0]!
      expect(report.kind).toBe('holders')
      const holders = report.kind === 'holders' ? report.holders : []
      expect(holders.length).toBe(1)
      const seen = holders[0]!
      expect(seen.lock).toBe('author')
      expect(seen.state).toBe('active')
      expect(seen.waitEventType).toBe('Timeout')
      expect(seen.waitEvent).toBe('PgSleep')
      expect(seen.statement?.includes('pg_sleep')).toBe(true)
      expect((seen.transactionMs ?? 0) > 1_400).toBe(true)

      await holder
      // Com a trava solta, o mesmo close passa (nada ficou preso).
      expect(await rooms.close(host, { roomId: room.roomId, generation: room.generation })).toEqual(
        { closed: true },
      )
    } finally {
      stop()
    }
  },
  30_000,
)
