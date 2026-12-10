import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { StudioReservationInput } from '../../src/domain/ports/studio-reservation-repository.port'
import type { CreateShowcaseThreadInput } from '../../src/domain/ports/thread-repository.port'
import {
  captureLearningPublicationAuthority,
  type LearningPublicationAuthority,
} from '../../src/domain/showcase/learning-publication-authority'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  accountDeletionFences,
  channels,
  learningPublicationSubjects,
  showcaseDeliveries,
  spaces,
  studioPublicationReservations,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'

// Prova de persistência: fonte Members é fixture declarada. A autoridade Auth real é do probe P1-02.
const databaseUrl = process.env.TEST_DATABASE_URL
describe.skipIf(!databaseUrl)('publicação de aula conserva o prazo até o efeito SQL', () => {
  let connection: DbConnection
  const ownedSpaces: string[] = []
  const at = Date.parse('2026-12-02T12:00:00.000Z')
  beforeAll(async () => {
    const url = new URL(databaseUrl!)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      throw new Error('Dedicated loopback database required')
    connection = createDbConnection(databaseUrl!, { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  })
  afterEach(async () => {
    await connection.db.execute(sql`drop trigger if exists qa_publication_wait on hub.threads`)
    await connection.db.execute(
      sql`drop trigger if exists qa_retirement_wait on hub.adult_removal_peer_receipts`,
    )
    await connection.db.execute(sql`drop function if exists hub.qa_publication_wait()`)
    for (const id of ownedSpaces.splice(0))
      await connection.db.delete(spaces).where(eq(spaces.id, id))
  })
  afterAll(async () => {
    await connection?.close()
  })
  async function fixture() {
    const channelId = randomUUID(),
      spaceId = randomUUID(),
      authorId = randomUUID(),
      accountId = randomUUID()
    ownedSpaces.push(spaceId)
    await connection.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'QA',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: new Date(at),
      updatedAt: new Date(at),
    })
    await connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Parede',
      createdAt: new Date(at),
      updatedAt: new Date(at),
    })
    let now = at + 100
    const authority: LearningPublicationAuthority = {
      transportStartedAt: new Date(at).toISOString(),
      receivedAt: new Date(at + 50).toISOString(),
      observedAt: new Date(at + 50).toISOString(),
      closed: false,
      source: {
        learnerProfileCreatedAt: '2026-01-01T00:00:00.000000Z',
        request: {
          actor: {
            kind: 'learner_profile',
            actor: { userId: accountId, profileId: authorId, sessionId: randomUUID() },
            sessionExpiresAt: new Date(at + 60_000).toISOString(),
          },
          lessonId: randomUUID(),
          blockId: randomUUID(),
        },
        identity: {
          kind: 'learner_profile',
          profileId: authorId,
          creatorAccountSnapshotId: randomUUID(),
        },
        checkedAt: new Date(at + 25).toISOString(),
        validUntil: new Date(at + 1_900).toISOString(),
        payload: {
          eligible: true,
          title: 'Jogo',
          summary: 'Meu projeto',
          defaultCoverUrl: null,
          chain: null,
          courseId: randomUUID(),
          audience: 'kids',
        },
      },
    }
    const originalAccountId = IdentityUuidSchema.parse(
      authority.source.identity.kind === 'learner_profile'
        ? authority.source.identity.creatorAccountSnapshotId
        : authority.source.identity.accountId,
    )
    const id = randomUUID()
    const post = {
      id,
      channelId,
      authorId,
      authorAccountId: originalAccountId,
      authorDisplayName: 'QA',
      authorPublic: false,
      title: 'Jogo',
      slug: id,
      body: 'Versão1',
      playId: randomUUID(),
      coverImageUrl: null,
      idempotencyKey: randomUUID(),
      showcaseSourceKey: randomUUID(),
      now: new Date(at),
      learningAuthority: authority,
      coursePublication: {
        userId: authorId,
        accountId: originalAccountId,
        courseId: authority.source.payload.courseId,
        audience: 'kids' as const,
      },
    }
    const reservation = {
      id: randomUUID(),
      scopeKey: randomUUID(),
      idempotencyKey: post.idempotencyKey,
      authorId,
      accountId: post.authorAccountId,
      audience: 'kids' as const,
      context: 'fixture-lesson',
      semanticHash: 'a'.repeat(64),
      snapshotHash: 'b'.repeat(64),
      now: new Date(at),
      learningAuthority: authority,
    }
    return {
      spaceId,
      authorizerAccountId: accountId,
      authority,
      post,
      reservation,
      repo: new DrizzleThreadRepository(connection.db, () => new Date(now)),
      clock: () => new Date(now),
      setClock: (value: number) => {
        now = value
      },
      expire: () => {
        now = at + 1_900
      },
    }
  }
  async function expireWhileWaiting<T>(key: string, work: () => Promise<T>, expire: () => void) {
    let release!: () => void, entered!: () => void
    const held = new Promise<void>((resolve) => {
        entered = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    const blocker = connection.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
      entered()
      await gate
    })
    await held
    const result = work().then(
      (value) => ({ value, error: null }),
      (error: unknown) => ({ value: null, error }),
    )
    try {
      const deadline = Date.now() + 2_000
      let waiting = false
      while (Date.now() < deadline) {
        const rows = await connection.db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory' limit 1`,
        )
        if (rows.length) {
          waiting = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waiting).toBe(true)
      expire()
    } finally {
      release()
      await blocker
    }
    const settled = await result
    expect(settled.error).toBeInstanceOf(Error)
    return settled
  }
  async function waitOnThreadWrite(key: string) {
    // Chave gerada exclusivamente pela prova; nada vem de rede ou de um usuário.
    if (!/^qa-publication:[a-f0-9-]{36}$/.test(key)) throw new Error('Invalid test key')
    await connection.db.execute(
      sql.raw(
        `create function hub.qa_publication_wait() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('${key}',0)); return NEW; end $$`,
      ),
    )
    await connection.db.execute(
      sql`create trigger qa_publication_wait before insert or update on hub.threads for each row execute function hub.qa_publication_wait()`,
    )
  }
  async function waitForAdvisoryCount(count: number) {
    const deadline = Date.now() + 2_000
    while (Date.now() < deadline) {
      const rows = await connection.db.execute(
        sql`select count(*)::int as n from pg_stat_activity where datname=current_database() and wait_event='advisory'`,
      )
      if (Number(rows[0]?.n) >= count) return
      await Bun.sleep(5)
    }
    throw new Error(`Expected ${count} actual advisory waiters`)
  }
  async function holdAdvisory(key: string) {
    let entered!: () => void, release!: () => void
    const enteredPromise = new Promise<void>((resolve) => {
        entered = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    const work = connection.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
      entered()
      await gate
    })
    await enteredPromise
    return {
      release: async () => {
        release()
        await work
      },
    }
  }
  async function retireAdult(accountId: string) {
    return new DrizzleAdultRemovalPeerRepository(connection.db, () => new Date(at + 100)).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'hub',
        operationId: randomUUID(),
        target: { kind: 'adult_account', accountId },
        expectedPurposeHash: '1'.repeat(64),
      },
      () => at + 100,
    )
  }
  async function adultFixture() {
    const f = await fixture(),
      accountId = f.post.authorId
    const authority: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        identity: { kind: 'adult_account', accountId },
        learnerProfileCreatedAt: null,
        request: {
          ...f.authority.source.request,
          actor: {
            kind: 'adult_account',
            accountId,
            sessionId: randomUUID(),
            sessionExpiresAt: new Date(at + 60_000).toISOString(),
          },
        },
        payload: { ...f.authority.source.payload, audience: 'adult' },
      },
    }
    const post: CreateShowcaseThreadInput = {
      ...f.post,
      learningAuthority: authority,
      authorAccountId: accountId,
      coursePublication: { ...f.post.coursePublication, accountId, audience: 'adult' },
    }
    const reservation: StudioReservationInput = {
      ...f.reservation,
      learningAuthority: authority,
      accountId,
      audience: 'adult',
    }
    await connection.db.update(spaces).set({ audience: 'adult' }).where(eq(spaces.id, f.spaceId))
    return { ...f, post, reservation, authority }
  }
  test('publicação adulta tardia não recria post ou reserva depois do recibo terminal', async () => {
    const f = await adultFixture()
    await retireAdult(f.post.authorId)
    for (const write of [
      () => f.repo.createShowcaseThread(f.post),
      () => f.repo.prepareStudioPublication(f.reservation),
    ]) {
      const error = await write().then(
        () => null,
        (error: unknown) => error,
      )
      expect(error).toBeInstanceOf(Error)
    }
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(studioPublicationReservations)
        .where(eq(studioPublicationReservations.id, f.reservation.id)),
    ).toHaveLength(0)
  })
  test('recibo adulto com UUID igual ao perfil não encerra a publicação infantil com B', async () => {
    const f = await fixture()
    await retireAdult(f.post.authorId)
    const result = await f.repo.createShowcaseThread(f.post)
    expect(result.thread.authorId).toBe(f.post.authorId)
    expect(result.thread.authorAccountId).toBe(f.post.authorAccountId)
    expect(await f.repo.prepareStudioPublication(f.reservation)).toMatchObject({
      state: 'finalized',
    })
  })
  test('publicação anterior segura a purga até incluir seu efeito na conferência', async () => {
    const f = await adultFixture(),
      key = `qa-publication:${randomUUID()}`
    await waitOnThreadWrite(key)
    const held = await holdAdvisory(key)
    const write = f.repo.createShowcaseThread(f.post)
    let purge: ReturnType<typeof retireAdult> | undefined
    try {
      await waitForAdvisoryCount(1)
      purge = retireAdult(f.post.authorId)
      await waitForAdvisoryCount(2)
    } finally {
      await held.release()
    }
    await write
    if (!purge) throw new Error('Purge did not start')
    const receipt = await purge
    expect(receipt.retained.ambiguous_threads).toBe(0)
    // Política hub v4: a publicação que entrou antes da purga sai com ela (só a lápide do vínculo).
    expect(receipt.retained.native_threads).toBe(0)
    expect(receipt.deleted.native_threads).toBe(1)
    expect(receipt.retained.learning_publication_bindings).toBe(1)
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await f.repo.createShowcaseThread(f.post).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(Error)
  })
  test('publicação posterior espera o recibo em gravação e não recria conteúdo', async () => {
    const f = await adultFixture(),
      key = `qa-publication:${randomUUID()}`
    await waitOnThreadWrite(key)
    await connection.db.execute(sql`drop trigger qa_publication_wait on hub.threads`)
    await connection.db.execute(
      sql`create trigger qa_retirement_wait before insert on hub.adult_removal_peer_receipts for each row execute function hub.qa_publication_wait()`,
    )
    const held = await holdAdvisory(key),
      purge = retireAdult(f.post.authorId)
    let write: Promise<unknown> | undefined
    try {
      await waitForAdvisoryCount(1)
      write = f.repo.createShowcaseThread(f.post).then(
        () => null,
        (error: unknown) => error,
      )
      await waitForAdvisoryCount(2)
    } finally {
      await held.release()
    }
    const receipt = await purge
    expect(receipt.retained.ambiguous_threads).toBe(0)
    expect(await write).toBeInstanceOf(Error)
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(showcaseDeliveries)
        .where(eq(showcaseDeliveries.threadId, f.post.id)),
    ).toHaveLength(0)
  })
  test('a fonte nativa não adota um post legado sem namespace persistido', async () => {
    const f = await fixture()
    const { learningAuthority: _authority, ...legacy } = f.post
    await f.repo.createShowcaseThread({ ...legacy, showcaseSourceKey: null })
    const error = await f.repo
      .adoptShowcaseSource(f.post.authorId, f.post.playId, f.post.showcaseSourceKey, f.authority)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error).toBeInstanceOf(Error)
    const [row] = await connection.db.select().from(threads).where(eq(threads.id, f.post.id))
    expect(row?.showcaseSourceKey).toBeNull()
  })
  test('colisão da idempotência não devolve o post adulto ao perfil de UUID igual', async () => {
    const f = await fixture(),
      adult = await adultFixture()
    const childAuthority: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        identity: {
          kind: 'learner_profile',
          profileId: adult.post.authorId,
          creatorAccountSnapshotId: f.post.authorAccountId,
        },
        request: {
          ...f.authority.source.request,
          actor: {
            kind: 'learner_profile',
            actor: {
              userId: f.authorizerAccountId,
              profileId: adult.post.authorId,
              sessionId: randomUUID(),
            },
            sessionExpiresAt: new Date(at + 60_000).toISOString(),
          },
        },
      },
    }
    await adult.repo.createShowcaseThread(adult.post)
    const error = await f.repo
      .createShowcaseThread({
        ...f.post,
        authorId: adult.post.authorId,
        idempotencyKey: adult.post.idempotencyKey,
        learningAuthority: childAuthority,
        coursePublication: { ...f.post.coursePublication, userId: adult.post.authorId },
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error).toBeInstanceOf(Error)
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
  })
  test('reserva e finalização conservam a origem A removida com nova sessão do responsável B', async () => {
    const f = await fixture(),
      actor = f.authority.source.request.actor
    if (actor.kind !== 'learner_profile') throw new Error('Invalid child fixture')
    await connection.db.insert(accountDeletionFences).values({ accountId: f.post.authorAccountId })
    const first = await f.repo.prepareStudioPublication(f.reservation)
    if (first.state !== 'reserved') throw new Error('Fixture was not reserved')
    const next: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        request: {
          ...f.authority.source.request,
          actor: {
            ...actor,
            actor: { ...actor.actor, userId: randomUUID(), sessionId: randomUUID() },
          },
        },
      },
    }
    const input = { ...f.reservation, learningAuthority: next }
    expect(await f.repo.prepareStudioPublication(input)).toMatchObject({
      state: 'reserved',
      reservationId: first.reservationId,
    })
    const result = await f.repo.finalizeStudioPublication(first.reservationId, input, {
      ...f.post,
      learningAuthority: next,
      playId: first.playId,
    })
    expect(result.thread.authorAccountId).toBe(f.post.authorAccountId)
    expect(
      (
        await connection.db
          .select()
          .from(studioPublicationReservations)
          .where(eq(studioPublicationReservations.id, first.reservationId))
      )[0]?.accountId,
    ).toBe(f.post.authorAccountId)
    expect(
      (
        await connection.db
          .select()
          .from(showcaseDeliveries)
          .where(eq(showcaseDeliveries.threadId, f.post.id))
      )[0]?.accountId,
    ).toBe(f.post.authorAccountId)
    expect(
      await f.repo.finalizeStudioPublication(first.reservationId, input, {
        ...f.post,
        learningAuthority: next,
        playId: first.playId,
      }),
    ).toMatchObject({ deduped: true })
    const bad = {
      ...input,
      id: randomUUID(),
      idempotencyKey: randomUUID(),
      scopeKey: randomUUID(),
      accountId: actor.actor.userId,
    }
    expect(
      await f.repo.prepareStudioPublication(bad).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(Error)
    expect(
      await connection.db
        .select()
        .from(studioPublicationReservations)
        .where(eq(studioPublicationReservations.id, bad.id)),
    ).toHaveLength(0)
  })
  test('a reserva antiga não ganha namespace por repetir seu UUID', async () => {
    const f = await fixture(),
      { learningAuthority: _authority, ...legacy } = f.reservation
    expect(await f.repo.prepareStudioPublication(legacy)).toMatchObject({ state: 'reserved' })
    expect(
      await f.repo.prepareStudioPublication(f.reservation).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(Error)
    expect(
      await connection.db
        .select()
        .from(learningPublicationSubjects)
        .where(eq(learningPublicationSubjects.targetId, f.reservation.id)),
    ).toHaveLength(0)
  })
  test('o mesmo perfil mantém seu post com outro responsável; geração e curso diferentes não o adotam', async () => {
    const f = await fixture(),
      actor = f.authority.source.request.actor
    if (actor.kind !== 'learner_profile') throw new Error('Invalid child fixture')
    await f.repo.createShowcaseThread(f.post)
    const next: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        request: {
          ...f.authority.source.request,
          actor: {
            ...actor,
            actor: { ...actor.actor, userId: randomUUID(), sessionId: randomUUID() },
          },
        },
      },
    }
    expect((await f.repo.findShowcaseBySourceKey(f.post.showcaseSourceKey, next))?.id).toBe(
      f.post.id,
    )
    for (const source of [
      { ...next.source, learnerProfileCreatedAt: '2026-01-01T00:00:00.000001Z' },
      { ...next.source, payload: { ...next.source.payload, courseId: randomUUID() } },
    ]) {
      const authority = { ...next, source }
      expect(
        await f.repo.findShowcaseBySourceKey(f.post.showcaseSourceKey, authority).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toBeInstanceOf(Error)
      expect(
        await f.repo
          .updateShowcaseThread({
            learningAuthority: authority,
            expectedChannelId: f.post.channelId,
            authorId: f.post.authorId,
            sourceKey: f.post.showcaseSourceKey,
            playId: f.post.playId,
            body: 'Versão errada',
            studioMeta: null,
            now: new Date(at),
          })
          .then(
            () => null,
            (error: unknown) => error,
          ),
      ).toBeInstanceOf(Error)
    }
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, f.post.id)))[0]?.body,
    ).toBe('Versão1')
  })
  test('reserva que esperou o lock da conta não nasce com prova vencida', async () => {
    const f = await fixture()
    await expireWhileWaiting(
      `hub-studio-account:${f.reservation.accountId}`,
      () => f.repo.prepareStudioPublication(f.reservation),
      f.expire,
    )
    expect(
      await connection.db
        .select()
        .from(studioPublicationReservations)
        .where(eq(studioPublicationReservations.id, f.reservation.id)),
    ).toHaveLength(0)
  })
  test('expirar durante INSERT desfaz post e notificação durável juntos', async () => {
    const f = await fixture(),
      key = `qa-publication:${randomUUID()}`
    await waitOnThreadWrite(key)
    await expireWhileWaiting(key, () => f.repo.createShowcaseThread(f.post), f.expire)
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(learningPublicationSubjects)
        .where(eq(learningPublicationSubjects.targetId, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(showcaseDeliveries)
        .where(eq(showcaseDeliveries.threadId, f.post.id)),
    ).toHaveLength(0)
  })
  test('finalização vencida conserva a reserva e não deixa post nem entrega', async () => {
    const f = await fixture(),
      reserved = await f.repo.prepareStudioPublication(f.reservation)
    if (reserved.state !== 'reserved') throw new Error('Fixture was not reserved')
    const key = `qa-publication:${randomUUID()}`
    await waitOnThreadWrite(key)
    await expireWhileWaiting(
      key,
      () =>
        f.repo.finalizeStudioPublication(reserved.reservationId, f.reservation, {
          ...f.post,
          playId: reserved.playId,
        }),
      f.expire,
    )
    const [saved] = await connection.db
      .select()
      .from(studioPublicationReservations)
      .where(eq(studioPublicationReservations.id, reserved.reservationId))
    expect(saved?.phase).toBe('reserved')
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(showcaseDeliveries)
        .where(eq(showcaseDeliveries.threadId, f.post.id)),
    ).toHaveLength(0)
  })
  test('checkpoint observado no serviço não pode regredir na transação', async () => {
    const f = await fixture()
    f.setClock(at + 800)
    const current = captureLearningPublicationAuthority(
      f.authority,
      {
        authorId: f.post.authorId,
        accountId: f.authorizerAccountId,
        courseId: f.post.coursePublication.courseId,
      },
      f.clock,
    )
    f.setClock(at + 300)
    const error = await f.repo
      .createShowcaseThread({ ...f.post, learningAuthority: structuredClone(current.authority) })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error).toBeInstanceOf(Error)
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
  })
  test('o autorizador B não pode virar a origem A do post nem da notificação', async () => {
    const f = await fixture()
    for (const altered of [
      { ...f.post, authorAccountId: f.authorizerAccountId },
      {
        ...f.post,
        coursePublication: { ...f.post.coursePublication, accountId: f.authorizerAccountId },
      },
    ]) {
      const error = await f.repo.createShowcaseThread(altered).then(
        () => null,
        (error: unknown) => error,
      )
      expect(error).toBeInstanceOf(Error)
    }
    expect(
      await connection.db.select().from(threads).where(eq(threads.id, f.post.id)),
    ).toHaveLength(0)
    expect(
      await connection.db
        .select()
        .from(showcaseDeliveries)
        .where(eq(showcaseDeliveries.threadId, f.post.id)),
    ).toHaveLength(0)
  })
  test('atualização vencida conserva o corpo original', async () => {
    const f = await fixture()
    await f.repo.createShowcaseThread(f.post)
    const key = `qa-publication:${randomUUID()}`
    await waitOnThreadWrite(key)
    await expireWhileWaiting(
      key,
      () =>
        f.repo.updateShowcaseThread({
          learningAuthority: f.authority,
          authorId: f.post.authorId,
          sourceKey: f.post.showcaseSourceKey,
          playId: f.post.playId,
          expectedChannelId: f.post.channelId,
          body: 'Versão2',
          studioMeta: null,
          now: new Date(at),
        }),
      f.expire,
    )
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, f.post.id)))[0]?.body,
    ).toBe('Versão1')
  })
  test('a origem institucional sobrevive à publicação após o resgate, à reserva e ao reenvio durável', async () => {
    const f = await fixture()
    const authority: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        identity: {
          kind: 'learner_profile',
          profileId: f.post.authorId,
          creatorAccountSnapshotId: null,
          provenance: {
            kind: 'institution',
            institutionId: randomUUID(),
            registrationId: randomUUID(),
          },
        },
      },
    }
    const post = {
      ...f.post,
      learningAuthority: authority,
      authorAccountId: null,
      coursePublication: { ...f.post.coursePublication, accountId: null },
    }
    const reservation = { ...f.reservation, learningAuthority: authority, accountId: null }
    const prepared = await f.repo.prepareStudioPublication(reservation)
    if (prepared.state !== 'reserved') throw new Error('A reserva institucional não foi criada.')
    const result = await f.repo.finalizeStudioPublication(prepared.reservationId, reservation, {
      ...post,
      playId: prepared.playId,
    })
    expect(result.thread.authorAccountId).toBeNull()
    const replay = await f.repo.finalizeStudioPublication(prepared.reservationId, reservation, {
      ...post,
      playId: prepared.playId,
    })
    expect(replay.thread.id).toBe(result.thread.id)
    const queue = await connection.db
      .select()
      .from(showcaseDeliveries)
      .where(eq(showcaseDeliveries.threadId, result.thread.id))
    expect(queue.length).toBe(1)
    expect(queue[0]?.publication).toMatchObject({
      protocol: 'hub-showcase-publication-v1',
      threadId: result.thread.id,
      subject: { creatorAccountSnapshotId: null, provenance: { kind: 'institution' } },
    })
    const changed: LearningPublicationAuthority = {
      ...authority,
      source: {
        ...authority.source,
        identity: {
          kind: 'learner_profile',
          profileId: f.post.authorId,
          creatorAccountSnapshotId: null,
          provenance: {
            kind: 'institution',
            institutionId: randomUUID(),
            registrationId: randomUUID(),
          },
        },
      },
    }
    await expect(
      f.repo.prepareStudioPublication({ ...reservation, learningAuthority: changed }),
    ).rejects.toBeInstanceOf(Error)
  })
})
