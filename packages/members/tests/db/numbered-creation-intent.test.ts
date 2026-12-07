/** SQL real; frames Auth e hashes de conteúdo são fixtures declaradas. Nenhuma chamada R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { readAdultCreationInventory } from '../../src/infrastructure/persistence/drizzle/adult-removal-creation-inventory'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { numberedCreationIntents } from '../../src/infrastructure/persistence/drizzle/numbered-creation-intent.schema'
import {
  accountDeletionFences,
  entitlements,
  learningCreations,
  learningMoldaObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { simulateCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-06-01T12:00:00Z'),
  limits = { maxItemBytes: 40 * 1024 * 1024, maxTotalBytes: 100 * 1024 * 1024, maxItemsPerTool: 20 }
const failure = async (work: Promise<unknown> | (() => Promise<unknown>)) => {
  try {
    await (typeof work === 'function' ? work() : work)
    return null
  } catch (error) {
    return error
  }
}
describe.skipIf(!accessRightsDatabaseUrl)('intenção numerada canônica aceita', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Virada, lote V5: o gravador canônico da família e do adulto só grava com a fonte virada.
    await simulateCanonicalCreationSource(database.connection)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function fixture(shared = false) {
    let time = base
    const id = randomUUID(),
      creator = shared ? id : randomUUID(),
      payer = randomUUID(),
      authorizer = randomUUID(),
      familyId = randomUUID(),
      clock = () => new Date(time),
      capture = (birth = '2020-01-01T00:00:00.123456Z') =>
        learningCreationContextFixture({
          kind: 'learner_profile',
          profileId: id,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: authorizer,
          familyId,
          financialOriginAccountId: payer,
          authCreatedAtUTC6: birth,
          clock,
        }),
      repo = new DrizzleCanonicalLearningCreationsRepository(db(), clock),
      command = {
        tool: 'molda' as const,
        itemId: randomUUID(),
        name: 'Modelo',
        kind: 'model',
        itemUpdatedAt: clock(),
        bytes: 20,
        thumb: null,
        formatVersion: 1,
        baseRevision: 0,
        limits,
        numberedIntent: numberedAcceptanceFixture(),
      }
    const license = await insertFreeToolLicenseFixture(db(), { payer, ref: 'molda', at: clock() })
    return {
      id,
      creator,
      payer,
      clock,
      capture,
      repo,
      command,
      license,
      setTime: (at: number) => {
        time = at
      },
    }
  }
  test('aceite exato tem prazo próprio e replay não aloca outra revisão; comandos diferentes conflitam', async () => {
    const f = await fixture(),
      first = await f.repo.reserve(f.capture(), f.command)
    if (!first.ok) throw new Error('Reserva ausente.')
    expect(first.numberedTicket?.expiresAt).toBe(new Date(base + 600_000).toISOString())
    expect(await f.repo.reserve(f.capture(), f.command)).toEqual(first)
    expect(
      await db()
        .select()
        .from(numberedCreationIntents)
        .where(eq(numberedCreationIntents.subjectId, f.id)),
    ).toHaveLength(1)
    expect(
      await f.repo.numberedIntent(f.capture(), {
        tool: f.command.tool,
        itemId: f.command.itemId,
        operationId: f.command.numberedIntent.operationId,
      }),
    ).toMatchObject({ state: 'pending', ticketHash: first.numberedTicketHash })
    expect(
      await failure(f.repo.reserve(f.capture(), { ...f.command, name: 'Outro nome' })),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await failure(f.repo.reserve(f.capture(), { ...f.command, numberedIntent: undefined })),
    ).toBeInstanceOf(Error)
    const [row] = await db()
      .select()
      .from(learningCreations)
      .where(eq(learningCreations.userId, f.id))
    expect(row?.lastReservedRevision).toBe(1)
  })
  test('40MB podem ser conferidos depois dos 2s, mas só fonte nova confirma; compra não é renovada', async () => {
    const f = await fixture(),
      old = f.capture(),
      command = { ...f.command, bytes: 40 * 1024 * 1024 },
      first = await f.repo.reserve(old, command)
    if (!first.ok) throw new Error('Reserva ausente.')
    const proof = numberedProofFixture(first)
    f.setTime(base + 3000)
    await db()
      .update(entitlements)
      .set({ status: 'revoked', revokedAt: f.clock() })
      .where(eq(entitlements.id, f.license))
    expect(
      await failure(() =>
        f.repo.commit(old, { ...command, revision: first.revision, numberedProof: proof }),
      ),
    ).toBeInstanceOf(Error)
    const result = await f.repo.commit(f.capture(), {
      ...command,
      revision: first.revision,
      numberedProof: proof,
    })
    expect(result).toMatchObject({
      ok: true,
      alreadyCommitted: false,
      numberedItem: { bytes: 40 * 1024 * 1024 },
    })
    expect(
      (
        await f.repo.numberedIntent(f.capture(), {
          tool: command.tool,
          itemId: command.itemId,
          operationId: proof.operationId,
        })
      ).state,
    ).toBe('committed')
  })
  test('ACK é histórico após nova revisão e TTL; prova diferente nunca recebe sucesso por revisão igual', async () => {
    const f = await fixture(),
      first = await f.repo.reserve(f.capture(), f.command)
    if (!first.ok) throw new Error('Reserva ausente.')
    const proof = numberedProofFixture(first),
      commit = { ...f.command, revision: first.revision, numberedProof: proof },
      a = await f.repo.commit(f.capture(), commit)
    const second = await f.repo.reserve(f.capture(), {
      ...f.command,
      name: 'Segunda',
      baseRevision: 1,
      numberedIntent: numberedAcceptanceFixture(),
    })
    if (!second.ok) throw new Error('Segunda reserva ausente.')
    await f.repo.commit(f.capture(), {
      ...f.command,
      revision: second.revision,
      numberedProof: numberedProofFixture(second),
    })
    f.setTime(base + 700_000)
    expect(await f.repo.commit(f.capture(), commit)).toMatchObject({
      ok: true,
      alreadyCommitted: true,
      numberedItem: { revision: 1, name: 'Modelo' },
      numberedAck: a.ok ? a.numberedAck : undefined,
    })
    expect(
      await failure(
        f.repo.commit(f.capture(), {
          ...commit,
          numberedProof: { ...proof, jsonSha256: '4'.repeat(64) },
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await failure(
        f.repo.commit(f.capture(), {
          ...commit,
          numberedProof: { ...proof, operationId: randomUUID() },
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      (await f.repo.get(f.capture(), { tool: f.command.tool, itemId: f.command.itemId }))?.revision,
    ).toBe(2)
  })
  test('duas reservas concorrentes do mesmo nonce aceitam uma intenção; substituição não reabre a antiga', async () => {
    const f = await fixture(),
      [a, b] = await Promise.all([
        f.repo.reserve(f.capture(), f.command),
        f.repo.reserve(f.capture(), f.command),
      ])
    expect(a).toEqual(b)
    if (!a.ok) throw new Error('Reserva ausente.')
    await f.repo.reserve(f.capture(), { ...f.command, numberedIntent: numberedAcceptanceFixture() })
    expect(
      await f.repo.numberedIntent(f.capture(), {
        tool: f.command.tool,
        itemId: f.command.itemId,
        operationId: f.command.numberedIntent.operationId,
      }),
    ).toMatchObject({ state: 'superseded' })
    expect(
      await failure(
        f.repo.commit(f.capture(), {
          ...f.command,
          revision: a.revision,
          numberedProof: numberedProofFixture(a),
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })
  test('falha no INSERT da intenção reverte reserva e registro de objeto', async () => {
    const f = await fixture()
    await database.connection.sql.unsafe(
      `create function members.fail_numbered_intent() returns trigger language plpgsql as $$ begin if NEW.subject_id='${f.id}'::uuid then raise exception 'falha privada da intenção'; end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger fail_numbered_intent before insert on members.numbered_creation_intents for each row execute function members.fail_numbered_intent()',
    )
    try {
      expect(await failure(f.repo.reserve(f.capture(), f.command))).toBeInstanceOf(Error)
    } finally {
      await database.connection.sql.unsafe(
        'drop trigger fail_numbered_intent on members.numbered_creation_intents',
      )
      await database.connection.sql.unsafe('drop function members.fail_numbered_intent()')
    }
    expect(
      await db().select().from(learningCreations).where(eq(learningCreations.userId, f.id)),
    ).toHaveLength(0)
    expect(
      await db().select().from(learningMoldaObjects).where(eq(learningMoldaObjects.userId, f.id)),
    ).toHaveLength(0)
    expect(await f.repo.reserve(f.capture(), f.command)).toMatchObject({ ok: true, revision: 1 })
  })
  test('falha ao gravar ACK reverte promoção; retry grava o mesmo resultado uma vez', async () => {
    const f = await fixture(),
      first = await f.repo.reserve(f.capture(), f.command)
    if (!first.ok) throw new Error('Reserva ausente.')
    const command = {
      ...f.command,
      revision: first.revision,
      numberedProof: numberedProofFixture(first),
    }
    await database.connection.sql.unsafe(
      `create function members.fail_numbered_ack() returns trigger language plpgsql as $$ begin if NEW.subject_id='${f.id}'::uuid then raise exception 'falha privada do ACK'; end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger fail_numbered_ack before update on members.numbered_creation_intents for each row execute function members.fail_numbered_ack()',
    )
    try {
      expect(await failure(f.repo.commit(f.capture(), command))).toBeInstanceOf(Error)
    } finally {
      await database.connection.sql.unsafe(
        'drop trigger fail_numbered_ack on members.numbered_creation_intents',
      )
      await database.connection.sql.unsafe('drop function members.fail_numbered_ack()')
    }
    expect(
      (await f.repo.get(f.capture(), { tool: f.command.tool, itemId: f.command.itemId }))?.revision,
    ).toBe(0)
    const [stored] = await db()
      .select()
      .from(numberedCreationIntents)
      .where(eq(numberedCreationIntents.subjectId, f.id))
    expect(stored?.ack).toBeNull()
    expect(await f.repo.commit(f.capture(), command)).toMatchObject({
      ok: true,
      alreadyCommitted: false,
    })
    expect(await f.repo.commit(f.capture(), command)).toMatchObject({
      ok: true,
      alreadyCommitted: true,
    })
  })
  test('criança e adulto de UUID igual e nonce igual conservam origem/geração; cerca A não fecha criança', async () => {
    const f = await fixture(true),
      adult = () =>
        learningCreationContextFixture({
          kind: 'adult_account',
          accountId: f.id,
          role: 'admin',
          clock: f.clock,
          authCreatedAtUTC6: '2019-01-01T00:00:00.654321Z',
        }),
      a = await f.repo.reserve(f.capture(), f.command),
      b = await f.repo.reserve(adult(), f.command)
    if (!a.ok || !b.ok) throw new Error('Reservas ausentes.')
    expect(a.numberedTicket?.storageKey).not.toBe(b.numberedTicket?.storageKey)
    const inventory = await readAdultCreationInventory(db(), f.id)
    expect(inventory.numbered_creation_intents).toBe(1)
    expect(inventory.creation_child_operational_records).toBeGreaterThanOrEqual(1)
    await db().insert(accountDeletionFences).values({ accountId: f.creator, createdAt: f.clock() })
    expect(
      await f.repo.commit(f.capture(), {
        ...f.command,
        revision: a.revision,
        numberedProof: numberedProofFixture(a),
      }),
    ).toMatchObject({ ok: true })
    expect(
      await failure(
        f.repo.commit(adult(), {
          ...f.command,
          revision: b.revision,
          numberedProof: numberedProofFixture(b),
        }),
      ),
    ).toBeInstanceOf(Error)
    expect(
      await failure(() =>
        f.repo.numberedIntent(f.capture('2020-01-01T00:00:00.123457Z'), {
          tool: f.command.tool,
          itemId: f.command.itemId,
          operationId: f.command.numberedIntent.operationId,
        }),
      ),
    ).toBeInstanceOf(Error)
  })
  test('expiração e tentativa prévia de retirada impedem promoção sem gerar ACK', async () => {
    const f = await fixture(),
      a = await f.repo.reserve(f.capture(), f.command)
    if (!a.ok) throw new Error('Reserva ausente.')
    await db()
      .update(learningMoldaObjects)
      .set({ attempts: 1 })
      .where(eq(learningMoldaObjects.userId, f.id))
    expect(
      await failure(
        f.repo.commit(f.capture(), {
          ...f.command,
          revision: a.revision,
          numberedProof: numberedProofFixture(a),
        }),
      ),
    ).toMatchObject({ code: 'CREATION_OBJECT_NOT_PROMOTABLE' })
    f.setTime(base + 600_000)
    expect(
      await f.repo.numberedIntent(f.capture(), {
        tool: f.command.tool,
        itemId: f.command.itemId,
        operationId: f.command.numberedIntent.operationId,
      }),
    ).toMatchObject({ state: 'expired' })
    expect(
      await failure(
        f.repo.commit(f.capture(), {
          ...f.command,
          revision: a.revision,
          numberedProof: numberedProofFixture(a),
        }),
      ),
    ).toBeInstanceOf(Error)
    const [row] = await db()
      .select()
      .from(numberedCreationIntents)
      .where(eq(numberedCreationIntents.subjectId, f.id))
    expect(row?.ack).toBeNull()
  })
  test('TTL da intenção vence após UPDATE, ainda dentro de Auth: promoção e ACK retrocedem juntos', async () => {
    const f = await fixture(),
      reservation = await f.repo.reserve(f.capture(), f.command)
    if (!reservation.ok) throw new Error('Reserva ausente.')
    const key = `numbered-ttl:${f.id}`,
      fn = `numbered_ttl_${randomUUID().replaceAll('-', '')}`,
      locked = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    await database.connection.sql.unsafe(
      `create function members.${fn}() returns trigger language plpgsql as $$ begin if NEW.subject_id='${f.id}'::uuid and NEW.revision>OLD.revision then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      `create trigger ${fn} after update on members.learning_creations for each row execute function members.${fn}()`,
    )
    const holder = database.connection.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
      const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!row) throw new Error('PID ausente.')
      locked.resolve(row.pid)
      await release.promise
    })
    let pending: Promise<unknown> | undefined
    try {
      const blocker = await locked.promise
      f.setTime(base + 599_000)
      const context = f.capture()
      pending = failure(
        f.repo.commit(context, {
          ...f.command,
          revision: reservation.revision,
          numberedProof: numberedProofFixture(reservation),
        }),
      )
      let witnessed = false
      const until = Date.now() + 900
      while (Date.now() < until) {
        const [row] = await database.connection.sql<
          { waiting: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))) as waiting`
        if (row?.waiting) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witnessed).toBe(true)
      // 1001ms na fonte Auth de 2s; só o prazo original da intenção está encerrado.
      f.setTime(base + 600_001)
      release.resolve()
      expect(await pending).toMatchObject({ code: 'LEARNING_IDENTITY_UNAVAILABLE' })
    } finally {
      release.resolve()
      await holder
      await pending
      await database.connection.sql.unsafe(`drop trigger ${fn} on members.learning_creations`)
      await database.connection.sql.unsafe(`drop function members.${fn}()`)
    }
    const [row] = await db()
        .select()
        .from(learningCreations)
        .where(eq(learningCreations.userId, f.id)),
      [intent] = await db()
        .select()
        .from(numberedCreationIntents)
        .where(eq(numberedCreationIntents.subjectId, f.id))
    expect(row?.revision).toBe(0)
    expect(row?.storageRef).toBeNull()
    expect(intent?.ack).toBeNull()
  })
  test('leitura privada recusa ticket adulterado sem devolver SQL ou snapshot bruto', async () => {
    const f = await fixture(),
      reservation = await f.repo.reserve(f.capture(), f.command)
    if (!reservation.ok || !reservation.numberedTicket) throw new Error('Reserva ausente.')
    await db()
      .update(numberedCreationIntents)
      .set({ ticket: { ...reservation.numberedTicket, gzipSha256: 'f'.repeat(64) } })
      .where(eq(numberedCreationIntents.subjectId, f.id))
    const error = await failure(
      f.repo.numberedIntent(f.capture(), {
        tool: f.command.tool,
        itemId: f.command.itemId,
        operationId: f.command.numberedIntent.operationId,
      }),
    )
    expect(error).toBeInstanceOf(LearningConflictError)
    expect(JSON.stringify(error)).not.toContain(f.creator)
    expect(JSON.stringify(error)).not.toContain('select')
  })
})
