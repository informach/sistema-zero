import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import { PINTA_PALETTE_WRITE_PROTOCOL } from '@sistemazero/core/creations/pinta-palette-writer'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { creationStorageKey } from '../../src/domain/creations/creation'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type { LearningCreationUpload } from '../../src/domain/ports/learning-creations-repository.port'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  creationInventoryFloors,
  creationSubjectBindings,
  creations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-02-10T12:00:00.000Z')
const clock = () => new Date(base)
const limits = { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 }
// O modo de referência chama o repositório produtivo anterior, sem substituir SQL ou Auth por mocks.
const baseline = process.env.LEARNING_CREATIONS_BASELINE === 'legacy'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: criações livres por sujeito no SQL real', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  const repo = (readClock = clock) => new DrizzleLearningCreationsRepository(db(), readClock)
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await activateEmptyConversationSourceFixture(db(), clock)
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })

  // Fixture de fatos Auth identificada: esta bateria prova persistência/locks, não a emissão da sessão.
  function child(shared = false) {
    const creator = randomUUID(),
      profileId = shared ? creator : randomUUID(),
      authorizer = randomUUID(),
      sessionId = randomUUID()
    const context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        authorizationVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId,
          effectiveProfileId: profileId,
          familyId: randomUUID(),
          supportCaseId: null,
          authorizationVersion: 1,
        },
      },
    }
    return { creator, profileId, authorizer, context }
  }
  const adult = (accountId: string): LearningStorageContext => ({
    kind: 'adult_account',
    accountId,
    executionWindow: {
      checkedAt: clock().toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  })
  const command = (name = 'Obra própria'): LearningCreationUpload => ({
    tool: 'molda',
    itemId: randomUUID(),
    name,
    kind: 'model',
    itemUpdatedAt: clock(),
    bytes: 20,
    thumb: null,
    baseRevision: 0,
    formatVersion: 1,
    limits,
  })
  const failure = async (run: () => Promise<unknown>) => {
    try {
      return await run().then(
        () => null,
        (error: unknown) => error,
      )
    } catch (error) {
      return error
    }
  }
  async function reserve(context: LearningStorageContext, input: LearningCreationUpload) {
    if (!baseline) return repo().reserve(context, input)
    const owner =
      context.kind === 'adult_account'
        ? { userId: context.accountId, accountId: context.accountId }
        : {
            userId: context.scope.identity.profileId,
            accountId: context.scope.identity.creatorAccountSnapshotId,
          }
    return new DrizzleCreationsRepository(
      db(),
      context.kind === 'adult_account' ? 'adult' : 'kids',
    ).reserveUpload({ ...input, ...owner, now: clock() })
  }
  async function removeAdult(accountId: string) {
    const operationId = randomUUID()
    return new DrizzleAdultRemovalPeerRepository(db(), clock).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'members',
        operationId,
        target: { kind: 'adult_account', accountId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      {
        request: {
          purpose: 'adult_removal_purpose_v2',
          operationId,
          target: { kind: 'adult_account', accountId },
        },
        purposeHash: 'a'.repeat(64),
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
        assertCurrent: () => base,
      },
    )
  }

  test('regressão: criança com UUID de A continua sob B quando o login de A está cercado', async () => {
    const f = child(true),
      input = command()
    await db().insert(accountDeletionFences).values({ accountId: f.creator, createdAt: clock() })
    const saved = await reserve(f.context, input)
    expect(saved.ok).toBe(true)
    const [row] = await db().select().from(creations).where(eq(creations.userId, f.profileId))
    expect(row).toMatchObject({ accountId: f.creator, audience: 'kids', pendingName: input.name })
  })
  test('regressão: recibo adulto terminal recusa nova reserva sem cerca global do criador', async () => {
    const f = child(true)
    await removeAdult(f.creator)
    expect(await failure(() => reserve(adult(f.creator), command()))).toBeInstanceOf(ForbiddenError)
    expect(
      await db()
        .select()
        .from(creations)
        .where(and(eq(creations.userId, f.creator), eq(creations.audience, 'adult'))),
    ).toHaveLength(0)
  })

  test('reserva/commit/replay e leitura mantêm origem A, novo autorizador C e namespace separado', async () => {
    const f = child(true),
      input = command(),
      native = repo(),
      other = command('Obra adulta')
    const reserved = await native.reserve(f.context, input),
      adultReserved = await native.reserve(adult(f.creator), other)
    if (!reserved.ok || !adultReserved.ok) throw new Error('A prova exige duas reservas reais.')
    const actor = randomUUID(),
      sid = randomUUID()
    const next: LearningStorageContext = {
      ...f.context,
      scope: {
        ...f.context.scope,
        actor: { ...f.context.scope.actor, userId: actor, sessionId: sid },
        verifiedActor: { ...f.context.scope.verifiedActor, actorId: actor, sessionId: sid },
      },
    }
    const commit = { tool: input.tool, itemId: input.itemId, revision: reserved.revision, limits }
    expect(await native.commit(next, commit)).toMatchObject({ ok: true, alreadyCommitted: false })
    expect(await native.commit(next, commit)).toMatchObject({ ok: true, alreadyCommitted: true })
    expect(await native.get(next, { tool: input.tool, itemId: input.itemId })).toMatchObject({
      accountId: f.creator,
      audience: 'kids',
      name: input.name,
      revision: reserved.revision,
    })
    expect(
      await native.get(adult(f.creator), { tool: input.tool, itemId: input.itemId }),
    ).toBeNull()
    expect((await native.list(next, { tool: 'molda', limit: 1 })).items).toHaveLength(1)
    expect(await native.reserve(next, input)).toMatchObject({ ok: false, reason: 'stale-base' })
  })
  test('leitura vazia é readonly e a proveniência divergente não é adotada', async () => {
    const f = child(),
      input = command()
    expect(await repo().list(f.context, { tool: 'molda', limit: 1 })).toEqual({
      items: [],
      nextCursor: null,
    })
    expect(
      await db()
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
    ).toHaveLength(0)
    const saved = await repo().reserve(f.context, input)
    expect(saved.ok).toBe(true)
    await db()
      .update(creations)
      .set({ accountId: randomUUID() })
      .where(eq(creations.userId, f.profileId))
    expect(
      await failure(() => repo().get(f.context, { tool: 'molda', itemId: input.itemId })),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(await failure(() => repo().reserve(f.context, command()))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
  })
  test('criança encerrada e adulto sem janela própria não materializam nem reabrem estado', async () => {
    const f = child()
    await db().insert(canonicalLearnerProfiles).values({
      profileId: f.profileId,
      creatorAccountSnapshotId: f.creator,
      createdAt: clock(),
      deletedAt: clock(),
    })
    expect(await failure(() => repo().reserve(f.context, command()))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await failure(() =>
        repo().reserve({ kind: 'adult_account', accountId: randomUUID() }, command()),
      ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })
  test('prazo vencido dentro do INSERT reverte reserva e identidade canônica', async () => {
    const f = child(),
      input = command(),
      started = Date.now(),
      liveClock = () => new Date(base + Date.now() - started)
    const expiring: LearningStorageContext = {
      ...f.context,
      executionWindow: {
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 100).toISOString(),
      },
    }
    await database.connection.sql.unsafe(
      `create function members.probe_creation_deadline() returns trigger language plpgsql as $$ begin if new.user_id='${f.profileId}'::uuid then perform pg_sleep(0.2); end if; return new; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger probe_creation_deadline before insert on members.creations for each row execute function members.probe_creation_deadline()',
    )
    try {
      expect(await failure(() => repo(liveClock).reserve(expiring, input))).toBeInstanceOf(
        LearningIdentityUnavailableError,
      )
      expect(
        await db().select().from(creations).where(eq(creations.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
      ).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe(
        'drop trigger if exists probe_creation_deadline on members.creations',
      )
      await database.connection.sql.unsafe(
        'drop function if exists members.probe_creation_deadline()',
      )
    }
  })
  test('clock inválido ou regressivo recusa antes de novos efeitos', async () => {
    const f = child()
    expect(
      await failure(() => repo(() => new Date(NaN)).reserve(f.context, command())),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    let calls = 0
    expect(
      await failure(() =>
        repo(() => new Date(base + (++calls === 2 ? -1 : 0))).reserve(f.context, command()),
      ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })
  test.each([
    'escritor-primeiro',
    'purga-primeiro',
  ] as const)('barreira SQL na ordem %s não cria nova reserva adulta após purga nem toca na criança igual', async (order) => {
    const f = child(true),
      input = command(),
      childInput = command('Obra infantil preservada')
    expect((await repo().reserve(f.context, childInput)).ok).toBe(true)
    let release = () => {},
      ready = () => {}
    const held = new Promise<void>((resolve) => {
        ready = resolve
      }),
      released = new Promise<void>((resolve) => {
        release = resolve
      })
    const holder = db().transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${f.creator}`},0))`,
      )
      ready()
      await released
    })
    const pending: Promise<unknown>[] = []
    const outcome = <T>(operation: Promise<T>) =>
      operation.then(
        (value) => ({ ok: true as const, value }),
        (error: unknown) => ({ ok: false as const, error }),
      )
    const wait = async (count: number) => {
      const deadline = Date.now() + 1500
      while (Date.now() < deadline) {
        const [state] = await db().execute<{
          waiting: number
        }>(sql`select count(*)::int as waiting from pg_locks
          where locktype='advisory' and not granted and database=(select oid from pg_database where datname=current_database())
          and objid::bigint=(hashtextextended(${`members-account:${f.creator}`},0) & 4294967295)
          and classid::bigint=((hashtextextended(${`members-account:${f.creator}`},0)>>32) & 4294967295)`)
        if (state && state.waiting >= count) return
        await Bun.sleep(5)
      }
      throw new Error('A prova não observou as duas operações esperando a conta real.')
    }
    try {
      await Promise.race([
        held,
        holder.then(() => {
          throw new Error('O bloqueador terminou antes de sinalizar a trava.')
        }),
      ])
      let purge: ReturnType<typeof outcome<Awaited<ReturnType<typeof removeAdult>>>>
      let writer: ReturnType<
        typeof outcome<Awaited<ReturnType<DrizzleLearningCreationsRepository['reserve']>>>
      >
      if (order === 'escritor-primeiro') {
        writer = outcome(repo().reserve(adult(f.creator), input))
        pending.push(writer)
        await wait(1)
        purge = outcome(removeAdult(f.creator))
        pending.push(purge)
      } else {
        purge = outcome(removeAdult(f.creator))
        pending.push(purge)
        await wait(1)
        writer = outcome(repo().reserve(adult(f.creator), input))
        pending.push(writer)
      }
      await wait(2)
      release()
      const result = await writer
      if (order === 'escritor-primeiro')
        expect(result).toMatchObject({ ok: true, value: { ok: true } })
      else {
        expect(result.ok).toBe(false)
        if (result.ok) throw new Error('Escrita adulta indevida.')
        expect(result.error).toBeInstanceOf(ForbiddenError)
      }
      const purged = await purge
      expect(purged.ok).toBe(true)
      if (!purged.ok) throw new Error('A purga real precisa concluir antes da conferência.')
      await Promise.all(pending)
      const adultRows = await db()
        .select()
        .from(creations)
        .where(and(eq(creations.userId, f.creator), eq(creations.audience, 'adult')))
      // Objetos/índice anteriores são retidos pela política 046003; não fingir que o peer os apagou.
      expect(adultRows).toHaveLength(order === 'escritor-primeiro' ? 1 : 0)
      expect(purged.value.retained.creations).toBe(order === 'escritor-primeiro' ? 1 : 0)
      if (order === 'escritor-primeiro')
        expect(adultRows[0]).toMatchObject({
          revision: 0,
          pendingRevision: 1,
          storageRef: null,
          pendingName: input.name,
        })
      expect(await failure(() => repo().reserve(adult(f.creator), command()))).toBeInstanceOf(
        ForbiddenError,
      )
      expect(
        await db()
          .select()
          .from(creations)
          .where(and(eq(creations.userId, f.creator), eq(creations.audience, 'kids'))),
      ).toHaveLength(1)
    } finally {
      release()
      await Promise.allSettled(pending)
      await holder
    }
  })
  test('commit tardio não promove objeto adulto após recibo e mantém o intento infantil de UUID igual', async () => {
    const f = child(true),
      native = repo(),
      input = command(),
      childInput = command()
    const reserved = await native.reserve(adult(f.creator), input),
      childReserved = await native.reserve(f.context, childInput)
    if (!reserved.ok || !childReserved.ok)
      throw new Error('As duas reservas precisam existir antes da remoção.')
    await removeAdult(f.creator)
    expect(
      await failure(() =>
        native.commit(adult(f.creator), {
          tool: input.tool,
          itemId: input.itemId,
          revision: reserved.revision,
          limits,
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await native.commit(f.context, {
        tool: childInput.tool,
        itemId: childInput.itemId,
        revision: childReserved.revision,
        limits,
      }),
    ).toMatchObject({ ok: true, alreadyCommitted: false })
    const rows = await db().select().from(creations).where(eq(creations.userId, f.creator))
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.audience === 'adult')).toMatchObject({
      revision: 0,
      pendingRevision: reserved.revision,
      storageRef: null,
    })
    expect(rows.find((row) => row.audience === 'kids')).toMatchObject({
      accountId: f.creator,
      revision: childReserved.revision,
    })
    expect(
      await failure(() => native.get(adult(f.creator), { tool: input.tool, itemId: input.itemId })),
    ).toBeInstanceOf(ForbiddenError)
  })
  test('cabeçalhos nativos de paleta e Estúdio são readonly mesmo com criador cercado', async () => {
    const f = child(true),
      native = repo()
    await db().insert(accountDeletionFences).values({ accountId: f.creator, createdAt: clock() })
    expect(await native.paletteHead(f.context)).toMatchObject({
      paletteHead: { exists: false, adopted: false, revision: 0 },
      download: null,
    })
    expect(await native.studioHead(f.context, { itemId: 'obra-nova' })).toMatchObject({
      studioHead: { exists: false, adopted: false, revision: 0 },
    })
    expect(
      await db()
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
    ).toHaveLength(0)
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })
  test('paleta protegida usa ticket real da reserva e conserva configuração, ACK e origem infantil', async () => {
    const f = child(true),
      native = repo()
    await db().insert(accountDeletionFences).values({ accountId: f.creator, createdAt: clock() })
    const input: LearningCreationUpload = {
      ...command('Minhas paletas'),
      tool: 'pinta',
      itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
      kind: 'palette-library',
      paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, baseGeneration: null },
    }
    const reserved = await native.reserve(f.context, input)
    if (!reserved.ok || !reserved.paletteTicket)
      throw new Error('A prova exige ticket criado pelo SQL da reserva.')
    // A verificação dos bytes no BFF/R2 é uma fronteira distinta desta prova transacional.
    const proof = { ticket: reserved.paletteTicket, sha256: 'a'.repeat(64) }
    expect(
      await native.commit(f.context, {
        tool: 'pinta',
        itemId: input.itemId,
        revision: reserved.revision,
        limits,
        paletteProof: proof,
      }),
    ).toMatchObject({ ok: true, alreadyCommitted: false })
    expect(
      await native.paletteTicket(f.context, {
        nonce: reserved.paletteTicket.nonce,
        revision: reserved.revision,
      }),
    ).toMatchObject({
      committed: true,
      item: { name: 'Minhas paletas', revision: reserved.revision },
    })
    expect(await native.paletteHead(f.context)).toMatchObject({
      paletteHead: { exists: true, adopted: true, revision: reserved.revision },
    })
    const [row] = await db().select().from(creations).where(eq(creations.userId, f.profileId))
    expect(row).toMatchObject({
      audience: 'kids',
      accountId: f.creator,
      paletteWriteReceipt: { ticket: reserved.paletteTicket },
    })
  })
  test('histórico da conta regular na Kids não pode ser adotado pelo perfil de UUID coincidente', async () => {
    const f = child(true),
      input = command('Obra anterior da conta'),
      legacy = new DrizzleCreationsRepository(db(), 'kids')
    // O produtor antigo aceita conta regular na Kids; audience/userId/origem coincidem com o futuro perfil.
    const reserved = await legacy.reserveUpload({
      ...input,
      userId: f.creator,
      accountId: f.creator,
      now: clock(),
    })
    if (!reserved.ok) throw new Error('A criação histórica válida da conta deve existir na prova.')
    expect(
      await legacy.commit({
        userId: f.creator,
        tool: input.tool,
        itemId: input.itemId,
        revision: reserved.revision,
        storageRef: creationStorageKey(
          f.creator,
          input.tool,
          input.itemId,
          reserved.revision,
          'kids',
        ),
        now: clock(),
        limits,
      }),
    ).toMatchObject({ ok: true })
    expect(
      await failure(() => repo().get(f.context, { tool: input.tool, itemId: input.itemId })),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
  })

  test('binding imutável é atômico à reserva, não muda no replay e sobrevive à compactação', async () => {
    const f = child(true),
      input = command(),
      native = repo()
    const reserved = await native.reserve(f.context, input)
    if (!reserved.ok) throw new Error('A reserva nativa precisa ser aceita.')
    const bindings = () =>
      db()
        .select()
        .from(creationSubjectBindings)
        .where(eq(creationSubjectBindings.userId, f.profileId))
    const original = await bindings()
    expect(original).toHaveLength(2)
    expect(
      original.every(
        (row) =>
          row.subjectKind === 'learner_profile' &&
          row.creatorAccountSnapshotId === f.creator &&
          row.source === 'native_reservation',
      ),
    ).toBe(true)
    expect(await native.get(f.context, { tool: input.tool, itemId: input.itemId })).toMatchObject({
      itemId: input.itemId,
      revision: 0,
    })
    expect(await bindings()).toEqual(original)
    // Compactação física da lápide é manutenção; não libera o identificador para outro sujeito.
    await db()
      .delete(creations)
      .where(and(eq(creations.userId, f.profileId), eq(creations.itemId, input.itemId)))
    expect(await bindings()).toEqual(original)
    await db()
      .update(creationSubjectBindings)
      .set({ subjectKind: 'adult_account' })
      .where(
        and(
          eq(creationSubjectBindings.userId, f.profileId),
          eq(creationSubjectBindings.scope, 'item'),
        ),
      )
    expect(await failure(() => native.reserve(f.context, input))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })

  test('piso antigo sem obra ou binding não é atribuído ao perfil por um cabeçalho GET', async () => {
    const f = child(true)
    await db().insert(creationInventoryFloors).values({
      userId: f.profileId,
      accountId: f.creator,
      audience: 'kids',
      tool: 'pinta',
      requiredVersion: 1,
    })
    expect(await failure(() => repo().paletteHead(f.context))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await db()
        .select()
        .from(creationSubjectBindings)
        .where(eq(creationSubjectBindings.userId, f.profileId)),
    ).toHaveLength(0)
    expect(
      await db()
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
    ).toHaveLength(0)
  })
  test('falha no binding após a reserva reverte índice e materialização do sujeito', async () => {
    const f = child(),
      input = command('Texto privado da criação que não deve atravessar a falha SQL'),
      triggerName = `creation_binding_failure_${randomUUID().replaceAll('-', '')}`
    await database.connection.sql.unsafe(
      `create function public.${triggerName}() returns trigger language plpgsql as $$ begin if NEW.user_id='${f.profileId}'::uuid then raise exception 'creation binding rollback witness'; end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      `create trigger ${triggerName} before insert on members.creation_subject_bindings for each row execute function public.${triggerName}()`,
    )
    try {
      const error = await failure(() => repo().reserve(f.context, input))
      expect(error).toMatchObject({ code: 'LEARNING_STORAGE_UNAVAILABLE' })
      expect(error).not.toHaveProperty('cause')
      expect(error).not.toHaveProperty('query')
      expect(error).not.toHaveProperty('params')
      expect(
        await db().select().from(creations).where(eq(creations.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(creationSubjectBindings)
          .where(eq(creationSubjectBindings.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
      ).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe(
        `drop trigger ${triggerName} on members.creation_subject_bindings`,
      )
      await database.connection.sql.unsafe(`drop function public.${triggerName}()`)
    }
  })
})
