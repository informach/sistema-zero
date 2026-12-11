import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  type PintaCausalBackfillAttestation,
  type PintaCausalBinding,
  type PintaCausalIntent,
  type PintaCausalMember,
  pintaCausalBlobKey,
  pintaCausalIntentHash,
} from '@sistemazero/core/creations/pinta-causal'
import { and, eq, sql } from 'drizzle-orm'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { PintaCausalError } from '../../src/domain/creations/pinta-causal-graph'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningPintaCausalRepository } from '../../src/domain/ports/learning-pinta-causal-repository.port'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { DrizzleLearningPintaCausalRepository } from '../../src/infrastructure/persistence/drizzle/learning-pinta-causal.repository'
import {
  learningAudience,
  learningSubjectCoordinates,
} from '../../src/infrastructure/persistence/drizzle/learning-subject-coordinates'
import { DrizzlePintaCausalRepository } from '../../src/infrastructure/persistence/drizzle/pinta-causal-units.repository'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  creationSubjectGenerations,
  learningCreations,
  learningPintaCausalObjects,
  learningPintaCausalUnits,
  pedagogicalCreationEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { useCreationSourceMode } from '../support/creation-source-mode-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-03-16T12:00:00.000Z'),
  clock = () => new Date(base)
const baseline = process.env.LEARNING_PINTA_CAUSAL_BASELINE === 'legacy'
type Put = Extract<PintaCausalMember, { action: 'put' }>
function put(itemId = 'obra', baseRevision = 0): Put {
  return {
    action: 'put',
    itemId,
    name: itemId,
    kind: 'pixel-sprite',
    bytes: 10,
    sha256: 'a'.repeat(64),
    itemUpdatedAt: clock().toISOString(),
    formatVersion: 7,
    baseRevision,
    operation: { type: baseRevision ? 'update' : 'create' },
  }
}
async function failure<T>(operation: Promise<T>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}
describe.skipIf(!accessRightsDatabaseUrl)('Pinta causal nativo: SQL por sujeito', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Virada, lote V5: o grafo canônico da família e do adulto só grava e lê com a fonte virada.
    if (!baseline) await useCreationSourceMode(database.connection, 'canonical')
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  const native = () => new DrizzleLearningPintaCausalRepository(database.connection.db, clock)
  function child(profileId = randomUUID(), birth = '2027-02-01T09:00:00.123456Z') {
    return learningCreationContextFixture({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: randomUUID(),
      authorizerAccountId: randomUUID(),
      familyId: randomUUID(),
      financialOriginAccountId: randomUUID(),
      authCreatedAtUTC6: birth,
      clock,
    })
  }
  async function prepared(
    context: LearningCreationContext,
    item = put(),
    epoch = '0',
    opId = randomUUID(),
    content?: import('@sistemazero/core/pedagogical-events').PedagogicalVerifiedContent,
  ) {
    const intent: PintaCausalIntent = {
      protocol: 1,
      opId,
      baseEpoch: epoch,
      reader: 7,
      members: [item],
      readSet: [],
    }
    const page = { ...intent, page: 0, pages: 1, intentHash: await pintaCausalIntentHash(intent) },
      reserved = await native().reserve(context, page)
    if (reserved.status.state !== 'reserved') throw new Error('Reserva ausente.')
    const binding = reserved.status.tickets[0]
    if (!binding) throw new Error('Vínculo ausente.')
    await native().attest(
      context,
      {
        purpose: 'pinta-unit-content-v1',
        binding,
        manifest: {
          version: 1,
          itemId: item.itemId,
          name: item.name,
          kind: item.kind,
          nativeSchema: 7,
          requiredNativeSchema: 1,
          backupVersion: 7,
          refs: [],
          doorSelectors: [],
        },
        transitions: [],
      },
      content,
    )
    return { binding, page, intent }
  }
  const sealed = (context: LearningCreationContext, binding: PintaCausalBinding) =>
    canonicalCreationObjectKey(context.identity, pintaCausalBlobKey(binding, 'sealed'))
  async function repository(): Promise<
    Pick<LearningPintaCausalRepository, 'reserve' | 'page' | 'status'>
  > {
    if (baseline) {
      const legacy = new DrizzlePintaCausalRepository(database.connection.db, clock),
        actor = (context: LearningCreationContext) => {
          const identity = context.identity
          return {
            ...learningSubjectCoordinates(identity),
            audience: learningAudience(identity.kind),
          }
        }
      return {
        reserve: (context, input) => legacy.reserve(actor(context), input),
        page: (context, input) => legacy.page(actor(context), input),
        status: (context, input) => legacy.status(actor(context), input),
      }
    }
    const { DrizzleLearningPintaCausalRepository } = await import(
      '../../src/infrastructure/persistence/drizzle/learning-pinta-causal.repository'
    )
    return new DrizzleLearningPintaCausalRepository(database.connection.db, clock)
  }
  test('unidade com desenhos relacionados publica os fatos em conjunto, uma vez por item', async () => {
    const context = child(),
      repo = native(),
      members = [put('primeiro'), put('segundo')]
    const intent: PintaCausalIntent = {
      protocol: 1,
      opId: randomUUID(),
      baseEpoch: '0',
      reader: 7,
      members,
      readSet: [],
    }
    const reserved = await repo.reserve(context, {
      ...intent,
      page: 0,
      pages: 1,
      intentHash: await pintaCausalIntentHash(intent),
    })
    if (reserved.status.state !== 'reserved') throw Error('reserva ausente')
    for (const binding of reserved.status.tickets)
      await repo.attest(
        context,
        {
          purpose: 'pinta-unit-content-v1',
          binding,
          manifest: {
            version: 1,
            itemId: binding.itemId,
            name: binding.itemId,
            kind: 'pixel-sprite',
            nativeSchema: 7,
            requiredNativeSchema: 1,
            backupVersion: 7,
            refs: [],
            doorSelectors: [],
          },
          transitions: [],
        },
        {
          version: 1,
          gzipSha256: 'a'.repeat(64),
          jsonSha256: 'b'.repeat(64),
          semanticSha256: (binding.itemId === 'primeiro' ? 'c' : 'd').repeat(64),
          hasContent: binding.itemId === 'primeiro',
        },
      )
    await repo.commit(context, { opId: intent.opId })
    await repo.commit(context, { opId: intent.opId })
    const rows = await database.connection.db
      .select()
      .from(pedagogicalCreationEvents)
      .where(
        eq(
          pedagogicalCreationEvents.subjectId,
          learningSubjectCoordinates(context.identity).userId,
        ),
      )
    expect(rows).toHaveLength(2)
    expect(new Set(rows.map((r) => r.hasContent))).toEqual(new Set([true, false]))
    expect(rows.every((r) => r.firstProjectSave === true && r.revision === 1)).toBe(true)
  })
  test('metadado do Pinta precisa corresponder ao gzip reservado e não gera evento ao falhar', async () => {
    const context = child()
    expect(
      await failure(
        prepared(context, put(), '0', randomUUID(), {
          version: 1,
          gzipSha256: 'f'.repeat(64),
          jsonSha256: 'b'.repeat(64),
          semanticSha256: 'c'.repeat(64),
          hasContent: true,
        }),
      ),
    ).toMatchObject({ reason: 'unverified-content' })
    expect(
      await database.connection.db
        .select()
        .from(pedagogicalCreationEvents)
        .where(
          eq(
            pedagogicalCreationEvents.subjectId,
            learningSubjectCoordinates(context.identity).userId,
          ),
        ),
    ).toHaveLength(0)
  })
  test('evento do Pinta causal acompanha publicação, versão e repetição sem duplicar', async () => {
    const context = child(),
      content = {
        version: 1 as const,
        gzipSha256: 'a'.repeat(64),
        jsonSha256: 'b'.repeat(64),
        semanticSha256: 'c'.repeat(64),
        hasContent: true,
      }
    const { binding } = await prepared(context, put(), '0', randomUUID(), content)
    expect(
      await database.connection.db
        .select()
        .from(pedagogicalCreationEvents)
        .where(
          eq(
            pedagogicalCreationEvents.subjectId,
            'profileId' in context.identity ? context.identity.profileId : '',
          ),
        ),
    ).toHaveLength(0)
    await native().commit(context, { opId: binding.opId })
    await native().commit(context, { opId: binding.opId })
    const events = await database.connection.db
      .select()
      .from(pedagogicalCreationEvents)
      .where(
        eq(
          pedagogicalCreationEvents.subjectId,
          'profileId' in context.identity ? context.identity.profileId : '',
        ),
      )
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({
      tool: 'pinta',
      revision: binding.revision,
      documentVersion: 7,
      documentSha256: content.jsonSha256,
      hasContent: true,
      contentChanged: true,
      firstProjectSave: true,
      effectiveBand: null,
    })
    const [head] = await database.connection.db
      .select()
      .from(learningCreations)
      .where(eq(learningCreations.itemId, 'obra'))
    expect(head?.pendingPedagogicalContent).toBeNull()
  })
  test('criança de A continua reservando com Study de B após cerca adulta A', async () => {
    const creator = randomUUID(),
      profileId = creator,
      authorizer = randomUUID(),
      context = learningCreationContextFixture({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: creator,
        authorizerAccountId: authorizer,
        familyId: randomUUID(),
        financialOriginAccountId: randomUUID(),
        authCreatedAtUTC6: '2027-02-01T09:00:00.123456Z',
        clock,
      })
    // Protocolo Auth identificado: a emissão real e o acesso comercial são qualificados na aplicação, não neste SQL.
    await database.connection.db
      .insert(accountDeletionFences)
      .values({ accountId: creator, createdAt: clock() })
    const intent: PintaCausalIntent = {
      protocol: 1,
      opId: randomUUID(),
      baseEpoch: '0',
      reader: 7,
      readSet: [],
      members: [
        {
          action: 'put',
          itemId: 'obra-crianca',
          name: 'Obra da criança',
          kind: 'pixel-sprite',
          bytes: 10,
          sha256: 'a'.repeat(64),
          itemUpdatedAt: clock().toISOString(),
          formatVersion: 7,
          baseRevision: 0,
          operation: { type: 'create' },
        },
      ],
    }
    const result = await (await repository()).reserve(context, {
      ...intent,
      page: 0,
      pages: 1,
      intentHash: await pintaCausalIntentHash(intent),
    })
    expect(result.status.state).toBe('reserved')
    expect(result.uploadBytes).toEqual({ 'obra-crianca': 10 })
  })
  test('adulto e criança de mesmo UUID gravam grafo, endereço e recibo separados; replay não grava novamente', async () => {
    const shared = randomUUID(),
      profile = child(shared),
      adult = learningCreationContextFixture({
        kind: 'adult_account',
        accountId: shared,
        role: 'admin',
        authCreatedAtUTC6: '2027-01-01T00:00:00.000001Z',
        clock,
      }),
      opId = randomUUID(),
      a = await prepared(adult, put(), '0', opId),
      p = await prepared(profile, put(), '0', opId),
      accepted = await native().commit(profile, { opId })
    expect(await native().commit(adult, { opId })).toMatchObject({ status: { state: 'committed' } })
    expect(await native().commit(profile, { opId })).toEqual(accepted)
    expect(await native().reserve(profile, p.page)).toEqual(accepted)
    const rows = await database.connection.db
      .select()
      .from(learningCreations)
      .where(eq(learningCreations.userId, shared))
    expect(new Set(rows.map((row) => row.subjectKind))).toEqual(
      new Set(['adult_account', 'learner_profile']),
    )
    expect(new Set(rows.map((row) => row.storageRef))).toEqual(
      new Set([sealed(adult, a.binding), sealed(profile, p.binding)]),
    )
    expect((await native().page(profile, { reader: 7 })).entries).toHaveLength(1)
    const changed = { ...p.intent, members: [put('outro')] },
      reused = { ...changed, page: 0, pages: 1, intentHash: await pintaCausalIntentHash(changed) }
    expect(await failure(native().reserve(profile, reused))).toMatchObject({
      reason: 'operation-conflict',
    })
    expect(JSON.stringify(profile)).toBe('{}')
  })
  test('leitura vazia não cria geração/perfil; geração UTC6 diferente recusa reuso sem alterar a obra', async () => {
    const empty = child(),
      emptyId = learningSubjectCoordinates(empty.identity).userId
    expect((await native().page(empty, { reader: 7 })).entries).toEqual([])
    expect(
      await database.connection.db
        .select()
        .from(creationSubjectGenerations)
        .where(eq(creationSubjectGenerations.subjectId, emptyId)),
    ).toHaveLength(0)
    expect(
      await database.connection.db
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, emptyId)),
    ).toHaveLength(0)
    const profile = child(),
      { binding } = await prepared(profile),
      identity = profile.identity
    if (identity.kind !== 'learner_profile' || identity.creatorAccountSnapshotId === null)
      throw new Error('Perfil com conta esperado nesta fixture.')
    const recreated = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId: identity.profileId,
      creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
      authorizerAccountId: randomUUID(),
      familyId: randomUUID(),
      financialOriginAccountId: null,
      authCreatedAtUTC6: '2027-02-01T09:00:00.123457Z',
      clock,
    })
    expect(await failure(native().page(recreated, { reader: 7 }))).toBeInstanceOf(
      CreationSubjectGenerationConflictError,
    )
    expect(await failure(native().commit(recreated, { opId: binding.opId }))).toBeInstanceOf(
      CreationSubjectGenerationConflictError,
    )
    expect((await native().commit(profile, { opId: binding.opId })).status.state).toBe('committed')
  })
  test('claim real impede promover chave; recibo durável impede reintrodução mesmo com fila recriada', async () => {
    const context = child(),
      { binding } = await prepared(context),
      key = sealed(context, binding),
      db = database.connection.db,
      retirement = new DrizzleCanonicalCreationRetirementRepository(db, clock)
    // Falha adversarial de calendário da fila: prova o gate mesmo antes da expiração da intenção.
    await db
      .update(learningPintaCausalObjects)
      .set({ notBefore: new Date(base - 1) })
      .where(eq(learningPintaCausalObjects.objectKey, key))
    const job = await retirement.claim(clock(), new Date(base - 600_000))
    if (!job || job.objectKey !== key) throw new Error('Claim da chave preparada ausente.')
    const denied = await failure(native().commit(context, { opId: binding.opId }))
    expect(denied).toBeInstanceOf(PintaCausalError)
    expect(denied).toMatchObject({ reason: 'operation-expired' })
    expect((await native().page(context, { reader: 7 })).entries).toEqual([])
    await retirement.confirm(job, clock())
    const owner = learningSubjectCoordinates(context.identity)
    await db.insert(learningPintaCausalObjects).values({
      id: randomUUID(),
      ...owner,
      subjectKind: context.identity.kind,
      audience: learningAudience(context.identity.kind),
      itemId: binding.itemId,
      objectKey: key,
      requiresFence: false,
      notBefore: new Date(base + 3600_000),
    })
    expect(await failure(native().commit(context, { opId: binding.opId }))).toMatchObject({
      reason: 'operation-expired',
    })
    expect(
      await db
        .select({ key: learningCreations.storageRef })
        .from(learningCreations)
        .where(
          and(
            eq(learningCreations.userId, owner.userId),
            sql`${learningCreations.storageRef} is not null`,
          ),
        ),
    ).toEqual([])
  })
  test('as projeções de inventário/galeria/arquivo usam a mesma cabeça; aborto não publica nem reabre nonce', async () => {
    const context = child(),
      { binding, page } = await prepared(context)
    expect(
      (await native().member(context, { opId: binding.opId, itemId: binding.itemId })).binding,
    ).toEqual(binding)
    expect((await native().abort(context, { opId: binding.opId })).status.state).toBe('aborted')
    expect((await native().reserve(context, page)).status.state).toBe('aborted')
    expect(await failure(native().commit(context, { opId: binding.opId }))).toMatchObject({
      reason: 'operation-conflict',
    })
    const next = await prepared(context, put('segunda'))
    await native().commit(context, { opId: next.binding.opId })
    const inventory = await native().page(context, { reader: 7 }),
      query = { itemId: 'segunda', revision: next.binding.revision, epoch: inventory.epoch },
      item = await native().item(context, { ...query, reader: 7 })
    expect(item.storageRef).toBe(sealed(context, next.binding))
    expect((await native().archivePage(context, {})).archive.entries).toEqual(inventory.entries)
    expect(
      (await native().galleryPage(context, {})).gallery.entries.map((entry) => entry.itemId),
    ).toEqual(['segunda'])
    expect(await native().archiveItem(context, query)).toEqual({ archive: item })
    expect(
      await native().galleryItem(context, { itemId: query.itemId, revision: query.revision }),
    ).toEqual(item)
    expect((await native().status(context, { opId: next.binding.opId })).status.state).toBe(
      'committed',
    )
  })
  test('backfill explícito conserva referência aceita e repete ACK sem promover um nonce diferente', async () => {
    const context = child(),
      { binding } = await prepared(context),
      owner = learningSubjectCoordinates(context.identity),
      db = database.connection.db
    await native().abort(context, { opId: binding.opId })
    const physical = `creations/${owner.userId}/pinta/importada/1.json.gz`
    // Linha canônica sintética já recuperada, sem fingir que esta fixture executou o importador histórico/R2.
    await db.insert(learningCreations).values({
      id: randomUUID(),
      ...owner,
      subjectKind: context.identity.kind,
      audience: 'kids',
      tool: 'pinta',
      itemId: 'importada',
      name: 'Importada',
      kind: 'pixel-sprite',
      revision: 1,
      formatVersion: 7,
      bytes: 10,
      storageRef: canonicalCreationObjectKey(context.identity, physical),
      itemUpdatedAt: clock(),
      createdAt: clock(),
      syncedAt: clock(),
    })
    const snapshot = await native().page(context, { reader: 7 }),
      ticket = await native().backfillTicket(context, {
        epoch: snapshot.epoch,
        itemId: 'importada',
        revision: 1,
        reader: 7,
      }),
      command: PintaCausalBackfillAttestation = {
        purpose: 'pinta-backfill-content-v1',
        binding: ticket.binding,
        sha256: 'b'.repeat(64),
        manifest: {
          version: 1,
          itemId: 'importada',
          name: 'Importada',
          kind: 'pixel-sprite',
          nativeSchema: 7,
          requiredNativeSchema: 1,
          backupVersion: 7,
          refs: [],
          doorSelectors: [],
        },
      },
      accepted = await native().backfillAttest(context, command)
    expect(accepted.entry.sha256).toBe(command.sha256)
    expect(await native().backfillAttest(context, command)).toEqual(accepted)
    const currentEpoch = (await native().page(context, { reader: 7 })).epoch
    expect(
      await failure(
        native().backfillAttest(context, {
          ...command,
          binding: { ...command.binding, baseEpoch: currentEpoch, nonce: randomUUID() },
        }),
      ),
    ).toMatchObject({ reason: 'unverified-content' })
  })
  test('prazo da intenção vence durante UPDATE real: Auth ainda válido não permite publicar nem avançar época', async () => {
    const input = {
        kind: 'learner_profile' as const,
        profileId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        authorizerAccountId: randomUUID(),
        familyId: randomUUID(),
        financialOriginAccountId: null,
        authCreatedAtUTC6: '2027-01-01T00:00:00.000001Z',
      },
      initial = learningCreationContextFixture({ ...input, clock }),
      { binding } = await prepared(initial),
      db = database.connection.db,
      lockName = `qa-pinta-expiry-${randomUUID()}`
    let time = base + 599_900,
      release = () => {},
      arrive = () => {}
    const currentClock = () => new Date(time),
      current = learningCreationContextFixture({ ...input, clock: currentClock }),
      barrier = new Promise<void>((resolve) => {
        release = resolve
      }),
      arrived = new Promise<void>((resolve) => {
        arrive = resolve
      })
    await db.execute(
      sql.raw(`create function members.qa_pinta_commit_expiry() returns trigger language plpgsql as $$
      begin if new.subject_id='${input.profileId}'::uuid and new.storage_ref is distinct from old.storage_ref then
        perform pg_advisory_xact_lock(hashtextextended('${lockName}',0)); end if; return new; end$$`),
    )
    await db.execute(sql`create trigger qa_pinta_commit_expiry before update on members.learning_creations
      for each row execute function members.qa_pinta_commit_expiry()`)
    const holder = db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lockName},0))`)
      arrive()
      await barrier
    })
    let pending: Promise<unknown> | undefined
    try {
      await Promise.race([
        arrived,
        holder.then(() => {
          throw new Error('Barreira SQL ausente.')
        }),
      ])
      pending = new DrizzleLearningPintaCausalRepository(db, currentClock)
        .commit(current, { opId: binding.opId })
        .then(
          (result) => ({ accepted: result }),
          (error: unknown) => error,
        )
      const deadline = Date.now() + 1000
      let witnessed = false
      do {
        const [state] = await db.execute<{ waiting: boolean }>(sql`select exists(
          select 1 from pg_locks l where l.locktype='advisory' and not l.granted
          and l.classid=((hashtextextended(${lockName},0)>>32)&4294967295)::oid
          and l.objid=(hashtextextended(${lockName},0)&4294967295)::oid) as waiting`)
        witnessed = state?.waiting === true
        if (!witnessed) await new Promise((resolve) => setTimeout(resolve, 5))
      } while (!witnessed && Date.now() < deadline)
      expect(witnessed).toBe(true)
      time += 200
      release()
      await holder
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
      const [row] = await db
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.userId, input.profileId)),
        [unit] = await db
          .select()
          .from(learningPintaCausalUnits)
          .where(eq(learningPintaCausalUnits.opId, binding.opId))
      expect(row?.storageRef).toBeNull()
      expect(unit?.state).toBe('reserved')
      expect((await native().page(initial, { reader: 7 })).epoch).toBe('0')
    } finally {
      release()
      await holder
      await pending
      await db.execute(sql`drop trigger qa_pinta_commit_expiry on members.learning_creations`)
      await db.execute(sql`drop function members.qa_pinta_commit_expiry()`)
    }
  })
})
