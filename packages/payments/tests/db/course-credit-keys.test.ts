import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { CourseCreditService } from '../../src/application/course-credit/course-credit.service'
import { CourseCreditConflictError } from '../../src/domain/payment/course-credit-claim'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import type { CourseCreditLookup } from '../../src/domain/ports/course-credit-lookup.port'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import { DrizzleCourseCreditLookup } from '../../src/infrastructure/persistence/drizzle/course-credit-lookup.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzlePaymentRepository,
  snapshotToRow,
} from '../../src/infrastructure/persistence/drizzle/payment.repository'
import {
  courseCreditKeys,
  outbox,
  payments,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('sistemazero_course_credit_keys_test')
const consumer = 'funnel-course-credit-keys'
const migrationsFolder = path.resolve(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const migrationOptions = {
  migrationsFolder,
  migrationsTable: 'payments_migrations',
  migrationsSchema: 'drizzle',
}
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
function postgresMessage(error: unknown): string | null {
  for (let current = error; current instanceof Error; current = current.cause)
    if ('code' in current && typeof current.code === 'string') return current.message
  return null
}
const at = new Date('2026-12-04T12:00:00.000Z')
function course(consumerId = consumer) {
  const payment = PaymentAggregate.create({
    consumerId,
    amount: Money.fromCents(19700),
    method: PaymentMethod.pix(),
    idempotencyKey: IdempotencyKey.create(`curso-${randomUUID()}`),
    metadata: { accountUserId: randomUUID() },
  })
  payment.markPaid(at)
  return payment
}
function command(source: PaymentAggregate) {
  return {
    operationId: randomUUID(),
    orderId: randomUUID(),
    familyId: randomUUID(),
    sourcePaymentId: source.id,
    buyerAccountId: String(source.metadata.accountUserId),
    amountCents: 19700,
  }
}
const journalSchema = z.object({
  version: z.string(),
  dialect: z.string(),
  entries: z.array(
    z.object({
      idx: z.number(),
      version: z.string(),
      when: z.number(),
      tag: z.string(),
      breakpoints: z.boolean(),
    }),
  ),
})

describe.skipIf(!url)('FAM-16: chaves duráveis do crédito no PostgreSQL', () => {
  let connection: DbConnection
  let repo: DrizzlePaymentRepository
  let lookup: DrizzleCourseCreditLookup
  let service: CourseCreditService
  beforeAll(async () => {
    if (!url) throw new Error('Banco não configurado.')
    connection = createDbConnection(url, { max: 8 })
    await migrate(connection.db, migrationOptions)
    repo = new DrizzlePaymentRepository(connection.db)
    lookup = new DrizzleCourseCreditLookup(connection.db)
    service = new CourseCreditService(
      repo,
      lookup,
      new DrizzleSubscriptionRepository(connection.db),
      () => at,
    )
  }, 60000)
  afterAll(async () => {
    await connection?.close()
  })
  async function savedCourse(consumerId = consumer) {
    const source = course(consumerId)
    await repo.save(source)
    const stored = await repo.findById(source.id)
    if (!stored) throw new Error('Fonte não gravada.')
    return stored
  }

  test('replay por operação e claim após A liberada e B arquivam conserva o recibo, inclusive após restart', async () => {
    const source = await savedCourse()
    const input = command(source)
    const a = await service.reserve(consumer, input)
    const released = await service.release(consumer, a.claim.id)
    const b = await service.reserve(consumer, {
      ...input,
      operationId: randomUUID(),
      orderId: randomUUID(),
    })
    const releasedB = await service.release(consumer, b.claim.id)
    const restarted = new CourseCreditService(
      new DrizzlePaymentRepository(connection.db),
      new DrizzleCourseCreditLookup(connection.db),
      new DrizzleSubscriptionRepository(connection.db),
      () => new Date('2027-01-01T12:00:00.000Z'),
    )
    expect(await restarted.reserve(consumer, input)).toEqual({ claim: released, created: false })
    expect(await restarted.release(consumer, a.claim.id)).toEqual(released)
    expect((await repo.findById(source.id))?.courseCredit).toEqual(releasedB)
    for (const changed of [
      { amountCents: 1 },
      { orderId: randomUUID() },
      { familyId: randomUUID() },
      { buyerAccountId: randomUUID() },
    ])
      expect(await failure(restarted.reserve(consumer, { ...input, ...changed }))).toBeInstanceOf(
        CourseCreditConflictError,
      )
    expect(await failure(restarted.apply(consumer, a.claim.id, true))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    expect(
      await failure(
        restarted.start(consumer, a.claim.id, [
          { chargeId: randomUUID(), idempotencyKey: 'antiga' },
        ]),
      ),
    ).toBeInstanceOf(CourseCreditConflictError)
    expect(await lookup.paymentIdByClaim('outro', a.claim.id)).toBeNull()
    expect(await lookup.paymentIdByOperation('outro', input.operationId)).toBeNull()
    const otherConsumer = 'other-course-credit'
    const other = await savedCourse(otherConsumer)
    await service.reserve(otherConsumer, { ...command(other), operationId: input.operationId })
    expect(await lookup.paymentIdByOperation(consumer, input.operationId)).toBe(source.id)
    expect(await lookup.paymentIdByOperation(otherConsumer, input.operationId)).toBe(other.id)
    expect(
      await connection.db
        .select()
        .from(courseCreditKeys)
        .where(eq(courseCreditKeys.sourcePaymentId, source.id)),
    ).toHaveLength(2)
  })

  test('lookup antes de A existir; A é liberada/arquivada antes do save da outra fonte: só a chave original fica', async () => {
    const a = await savedCourse(),
      other = await savedCourse()
    const input = command(a)
    let resume = () => {},
      observed = () => {}
    const held = new Promise<void>((resolve) => {
      resume = resolve
    })
    const arrived = new Promise<void>((resolve) => {
      observed = resolve
    })
    const stale: CourseCreditLookup = {
      paymentIdByClaim: (c, id) => lookup.paymentIdByClaim(c, id),
      uniqueViolation: (error) => lookup.uniqueViolation(error),
      paymentIdByOperation: async (c, id) => {
        const result = await lookup.paymentIdByOperation(c, id)
        observed()
        await held
        return result
      },
    }
    const before = other.toSnapshot()
    const pending = failure(
      new CourseCreditService(
        repo,
        stale,
        new DrizzleSubscriptionRepository(connection.db),
        () => at,
      ).reserve(consumer, {
        ...input,
        sourcePaymentId: other.id,
        familyId: randomUUID(),
        orderId: randomUUID(),
      }),
    )
    try {
      await arrived
      const first = await service.reserve(consumer, input)
      const released = await service.release(consumer, first.claim.id)
      const b = await service.reserve(consumer, {
        ...input,
        operationId: randomUUID(),
        orderId: randomUUID(),
      })
      await service.release(consumer, b.claim.id)
      resume()
      expect(await pending).toBeInstanceOf(CourseCreditConflictError)
      expect((await repo.findById(other.id))?.toSnapshot()).toEqual(before)
      expect(
        await connection.db
          .select()
          .from(courseCreditKeys)
          .where(eq(courseCreditKeys.sourcePaymentId, other.id)),
      ).toEqual([])
      expect(await service.reserve(consumer, input)).toEqual({ claim: released, created: false })
      expect((await repo.findById(a.id))?.courseCredit?.id).toBe(b.claim.id)
    } finally {
      resume()
      await pending
    }
  })

  test('CAS perdedor não deixa chaves, e erro do outbox desfaz pagamento/chaves/eventos juntos', async () => {
    const source = await savedCourse()
    const stale = await repo.findById(source.id)
    if (!stale) throw new Error('Fonte ausente.')
    await service.reserve(consumer, command(source))
    const staleInput = command(stale)
    stale.reserveCourseCredit({ ...staleInput, consumerId: consumer }, at)
    expect(await failure(repo.save(stale))).toBeInstanceOf(ConcurrencyConflictError)
    expect(await lookup.paymentIdByOperation(consumer, staleInput.operationId)).toBeNull()
    const fresh = course()
    const input = command(fresh)
    fresh.reserveCourseCredit({ ...input, consumerId: consumer }, at)
    await connection.sql`create function payments.fam16_fail_outbox() returns trigger language plpgsql as $$ begin raise exception 'FAM16_OUTBOX_FAIL'; end $$`
    await connection.sql`create trigger fam16_fail_outbox before insert on payments.outbox for each row execute function payments.fam16_fail_outbox()`
    try {
      expect(postgresMessage(await failure(repo.save(fresh)))).toBe('FAM16_OUTBOX_FAIL')
      expect(await repo.findById(fresh.id)).toBeNull()
      expect(await lookup.paymentIdByOperation(consumer, input.operationId)).toBeNull()
      expect(
        await connection.db.select().from(outbox).where(eq(outbox.aggregateId, fresh.id)),
      ).toEqual([])
    } finally {
      await connection.sql`drop trigger fam16_fail_outbox on payments.outbox`
      await connection.sql`drop function payments.fam16_fail_outbox()`
    }
    await repo.save(fresh)
    expect(await lookup.paymentIdByOperation(consumer, input.operationId)).toBe(fresh.id)
    expect(
      (await connection.db.select().from(outbox).where(eq(outbox.aggregateId, fresh.id))).length >
        0,
    ).toBe(true)
  })

  test('writer antigo é recusado no COMMIT; chave e recibo histórico não podem ser apagados ou alterados', async () => {
    const source = await savedCourse(),
      input = command(source)
    source.reserveCourseCredit({ ...input, consumerId: consumer }, at)
    let sawUpdate = false
    const refused = await failure(
      connection.db.transaction(async (tx) => {
        await tx
          .update(payments)
          .set({ metadata: source.metadata })
          .where(eq(payments.id, source.id))
        sawUpdate = true
      }),
    )
    expect(sawUpdate).toBe(true)
    expect(postgresMessage(refused)).toBe('COURSE_CREDIT_KEYS_SOURCE_MISMATCH')
    expect((await repo.findById(source.id))?.courseCredit).toBeNull()
    const a = await service.reserve(consumer, input)
    await service.release(consumer, a.claim.id)
    await service.reserve(consumer, { ...input, operationId: randomUUID(), orderId: randomUUID() })
    const other = await savedCourse()
    const otherBefore = other.toSnapshot()
    other.reserveCourseCredit({ ...command(other), consumerId: consumer }, at)
    const collision = PaymentAggregate.restore({
      ...other.toSnapshot(),
      metadata: { ...other.metadata, courseCredit: { ...other.courseCredit, id: a.claim.id } },
    })
    expect(await failure(repo.save(collision))).toBeInstanceOf(CourseCreditConflictError)
    expect((await repo.findById(other.id))?.toSnapshot()).toEqual(otherBefore)
    expect(
      postgresMessage(
        await failure(
          connection.db
            .update(courseCreditKeys)
            .set({ operationId: randomUUID() })
            .where(eq(courseCreditKeys.claimId, a.claim.id)),
        ),
      ),
    ).toBe('COURSE_CREDIT_KEYS_IMMUTABLE')
    expect(
      postgresMessage(
        await failure(
          connection.db.delete(courseCreditKeys).where(eq(courseCreditKeys.claimId, a.claim.id)),
        ),
      ),
    ).toBe('COURSE_CREDIT_KEYS_IMMUTABLE')
    expect(
      postgresMessage(
        await failure(
          connection.db
            .update(payments)
            .set({ metadata: { accountUserId: input.buyerAccountId } })
            .where(eq(payments.id, source.id)),
        ),
      ),
    ).toBe('COURSE_CREDIT_KEYS_SOURCE_MISMATCH')
    expect(
      postgresMessage(
        await failure(
          connection.db.insert(courseCreditKeys).values({
            claimId: randomUUID(),
            consumerId: 'outro',
            operationId: randomUUID(),
            sourcePaymentId: source.id,
          }),
        ),
      ),
    ).toBe('COURSE_CREDIT_KEYS_SOURCE_MISMATCH')
    const stored = await repo.findById(source.id)
    if (!stored) throw new Error('Fonte ausente.')
    const changed = {
      ...stored.metadata,
      courseCreditHistory: [
        { ...stored.courseCreditById(a.claim.id), releaseReason: 'SOURCE_REFUNDED' },
      ],
    }
    expect(
      postgresMessage(
        await failure(
          connection.db
            .update(payments)
            .set({ metadata: changed })
            .where(eq(payments.id, source.id)),
        ),
      ),
    ).toBe('COURSE_CREDIT_RECEIPT_IMMUTABLE')
    const columns =
      await connection.sql`select column_name from information_schema.columns where table_schema='payments' and table_name='course_credit_keys' order by column_name`
    expect(columns.map((row) => row.column_name)).toEqual([
      'claim_id',
      'consumer_id',
      'operation_id',
      'source_payment_id',
    ])
  })

  /** Migra prefixo oficial até0039 em fixture temporária; nenhum artefato publicado é editado. */
  async function legacy(work: (db: DbConnection) => Promise<void>) {
    if (!url) throw new Error('Banco não configurado.')
    const name = `fam16_legacy_${randomUUID().replaceAll('-', '')}`
    const base = new URL(url)
    base.pathname = '/postgres'
    const admin = postgres(base.toString(), { max: 1, onnotice() {} })
    const tempRoot = path.resolve(import.meta.dir, '../../.tmp/fam16-migrations')
    const folder = path.join(tempRoot, name)
    if (path.dirname(folder) !== tempRoot) throw new Error('Fixture fora da raiz descartável.')
    let db: DbConnection | undefined
    try {
      await admin.unsafe(`create database "${name}"`)
      base.pathname = `/${name}`
      db = createDbConnection(base.toString(), { max: 6 })
      const journal = journalSchema.parse(
        JSON.parse(await readFile(path.join(migrationsFolder, 'meta/_journal.json'), 'utf8')),
      )
      const entries = journal.entries.filter((entry) => entry.idx <= 39)
      if (entries.at(-1)?.idx !== 39) throw new Error('Prefixo0039 ausente.')
      await mkdir(path.join(folder, 'meta'), { recursive: true })
      await writeFile(
        path.join(folder, 'meta/_journal.json'),
        JSON.stringify({ ...journal, entries }),
      )
      for (const entry of entries)
        await copyFile(
          path.join(migrationsFolder, `${entry.tag}.sql`),
          path.join(folder, `${entry.tag}.sql`),
        )
      await migrate(db.db, { ...migrationOptions, migrationsFolder: folder })
      await work(db)
    } finally {
      await db?.close()
      await admin.unsafe(`drop database if exists "${name}" with (force)`)
      await admin.end({ timeout: 2 })
      await rm(folder, { recursive: true, force: true })
    }
  }

  test('0039→atual: backfill preserva A/B, não emite eventos e o migrador pode repetir', async () => {
    await legacy(async (db) => {
      const source = course(),
        input = command(source)
      const a = source.reserveCourseCredit({ ...input, consumerId: consumer }, at)
      const released = source.releaseCourseCredit(a.claim.id, 'BEFORE_TARGET_EXECUTION', at).claim
      const b = source.reserveCourseCredit(
        { ...input, operationId: randomUUID(), orderId: randomUUID(), consumerId: consumer },
        at,
      )
      source.releaseCourseCredit(b.claim.id, 'BEFORE_TARGET_EXECUTION', at)
      const snapshot = source.toSnapshot()
      await db.db.insert(payments).values(snapshotToRow(snapshot))
      await migrate(db.db, migrationOptions)
      await migrate(db.db, migrationOptions)
      const fresh = new CourseCreditService(
        new DrizzlePaymentRepository(db.db),
        new DrizzleCourseCreditLookup(db.db),
        new DrizzleSubscriptionRepository(db.db),
        () => at,
      )
      expect(await fresh.reserve(consumer, input)).toEqual({ claim: released, created: false })
      expect(await fresh.release(consumer, a.claim.id)).toEqual(released)
      expect((await new DrizzlePaymentRepository(db.db).findById(source.id))?.metadata).toEqual(
        snapshot.metadata,
      )
      expect(await db.db.select().from(outbox)).toEqual([])
      expect(await db.db.select().from(courseCreditKeys)).toHaveLength(2)
    })
  }, 60000)

  test.each([
    'operationId',
    'id',
  ] as const)('0039→atual: colisão histórica entre fontes aborta sem escolher vencedor nem alterar pagamentos', async (key) => {
    await legacy(async (db) => {
      const a = course(),
        b = course(),
        input = command(a)
      const first = a.reserveCourseCredit({ ...input, consumerId: consumer }, at)
      a.releaseCourseCredit(first.claim.id, 'BEFORE_TARGET_EXECUTION', at)
      a.reserveCourseCredit(
        { ...input, operationId: randomUUID(), orderId: randomUUID(), consumerId: consumer },
        at,
      )
      b.reserveCourseCredit(
        { ...command(b), operationId: input.operationId, consumerId: consumer },
        at,
      )
      const bSnapshot = b.toSnapshot()
      const bRow = snapshotToRow({
        ...bSnapshot,
        metadata: {
          ...bSnapshot.metadata,
          courseCredit: {
            ...b.courseCredit,
            operationId: key === 'operationId' ? input.operationId : randomUUID(),
            id: key === 'id' ? first.claim.id : b.courseCredit?.id,
          },
        },
      })
      await db.db.insert(payments).values([snapshotToRow(a.toSnapshot()), bRow])
      expect(postgresMessage(await failure(migrate(db.db, migrationOptions)))).toBe(
        'COURSE_CREDIT_KEYS_BACKFILL_CONFLICT',
      )
      const [table] = await db.sql`select to_regclass('payments.course_credit_keys')::text as name`
      expect(table?.name ?? null).toBeNull()
      const rows = await db.db.select().from(payments)
      expect(rows).toHaveLength(2)
      expect(rows.find((row) => row.id === a.id)?.metadata).toEqual(a.metadata)
      expect(rows.find((row) => row.id === b.id)?.metadata).toEqual(bRow.metadata)
    })
  }, 60000)

  test('0039→atual: histórico com chave repetida também exige revisão e não é deduplicado', async () => {
    await legacy(async (db) => {
      const source = course(),
        input = command(source)
      const a = source.reserveCourseCredit({ ...input, consumerId: consumer }, at)
      const released = source.releaseCourseCredit(a.claim.id, 'BEFORE_TARGET_EXECUTION', at).claim
      const metadata = { ...source.metadata, courseCreditHistory: [released] }
      await db.db.insert(payments).values({ ...snapshotToRow(source.toSnapshot()), metadata })
      expect(postgresMessage(await failure(migrate(db.db, migrationOptions)))).toBe(
        'COURSE_CREDIT_KEYS_AMBIGUOUS',
      )
      const [table] = await db.sql`select to_regclass('payments.course_credit_keys')::text as name`
      expect(table?.name ?? null).toBeNull()
      expect((await db.db.select().from(payments))[0]?.metadata).toEqual(metadata)
    })
  }, 60000)

  test('0039→atual: writer enfileirado antes da migração vê o guard novo ao COMMIT', async () => {
    await legacy(async (db) => {
      const source = course(),
        input = command(source)
      await db.db.insert(payments).values(snapshotToRow(source.toSnapshot()))
      source.reserveCourseCredit({ ...input, consumerId: consumer }, at)
      const owner = await db.sql.reserve()
      await owner`begin`
      await owner`lock table payments.payments in share mode`
      const [identity] = await owner`select pg_backend_pid() as pid`
      if (!identity) throw new Error('Posse SQL ausente.')
      const ownerPid = Number(identity.pid)
      const waiting = async (mode: string) => {
        for (let i = 0; i < 500; i++) {
          const [row] = await db.sql`select l.pid from pg_locks l
            where l.database=(select oid from pg_database where datname=current_database())
              and l.relation='payments.payments'::regclass and l.mode=${mode}
              and not l.granted and ${ownerPid}=any(pg_blocking_pids(l.pid))`
          if (row) return Number(row.pid)
        }
        throw new Error('Espera na tabela/fila exata não foi testemunhada.')
      }
      let unlocked = false,
        wrote = false
      let writer: Promise<unknown> | undefined
      const migration = failure(migrate(db.db, migrationOptions))
      try {
        const migratingPid = await waiting('ShareRowExclusiveLock')
        writer = failure(
          db.sql.begin(async (tx) => {
            const rows =
              await tx`update payments.payments set metadata=${JSON.stringify(source.metadata)}::jsonb,
            version=version+1 where id=${source.id}::uuid and version=0 returning id`
            wrote = rows.length === 1
          }),
        )
        const writerPid = await waiting('RowExclusiveLock')
        expect(writerPid === migratingPid).toBe(false)
        await owner`commit`
        unlocked = true
        owner.release()
        expect(await migration).toBeNull()
        expect(postgresMessage(await writer)).toBe('COURSE_CREDIT_KEYS_SOURCE_MISMATCH')
        expect(wrote).toBe(true)
        expect(
          (await new DrizzlePaymentRepository(db.db).findById(source.id))?.courseCredit,
        ).toBeNull()
        expect(await db.db.select().from(courseCreditKeys)).toEqual([])
      } finally {
        if (!unlocked) {
          await owner`rollback`
          owner.release()
        }
        await migration
        await writer
      }
    })
  }, 60000)
})
