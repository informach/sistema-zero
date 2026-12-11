import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import { PINTA_PALETTE_WRITE_PROTOCOL } from '@sistemazero/core/creations/pinta-palette-writer'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  type StudioSealedRequirements,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type {
  StudioSealedCommitProof,
  StudioSealedTicket,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { eq } from 'drizzle-orm'
import { CreationObjectNotPromotableError } from '../../src/domain/creations/creation-object-state.errors'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningCreationUpload } from '../../src/domain/ports/learning-creations-repository.port'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { canonicalCreationSqlStore } from '../../src/infrastructure/persistence/drizzle/creation-sql-store'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import {
  learningAudience,
  learningSubjectCoordinates,
} from '../../src/infrastructure/persistence/drizzle/learning-subject-coordinates'
import { bumpPintaEpoch } from '../../src/infrastructure/persistence/drizzle/pinta-causal-scope'
import {
  accountDeletionFences,
  adultJourneyGrants,
  adultJourneyPolicy,
  canonicalLearnerProfiles,
  creationInventoryFloors,
  creations,
  learningCreationInventoryFloors,
  learningCreations,
  learningPintaCausalObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { enterCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const at = Date.parse('2027-03-10T12:00:00.000Z'),
  clock = () => new Date(at)
const limits = { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 }
describe.skipIf(!accessRightsDatabaseUrl)('P1-02 U1b: stores canônicos de criações', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const db = () => database.connection.db
  const native = (readClock = clock) =>
    new DrizzleCanonicalLearningCreationsRepository(db(), readClock)
  async function openDatabase() {
    const opened = await openAccessRightsDatabase()
    await opened.connection.db.insert(adultJourneyPolicy).values({
      id: 'adult',
      version: 1,
      updatedAt: clock(),
      policy: {
        schemaVersion: 1,
        stages: [{ id: 'inicio', title: 'Início', requirements: [], capabilities: ['pinta'] }],
      },
    })
    return opened
  }
  beforeAll(async () => {
    database = await openDatabase()
    // Virada, lotes V5 e V7a: o gravador canônico da família e do adulto só grava com a fonte
    // virada (a ativação de verdade deste banco).
    await enterCanonicalCreationSource(database.connection)
  }, 60000)
  /**
   * Lote V7a (revisão): a prova que semeia o V1 (só em `legacy`, pelo gatilho 0219) roda num banco
   * próprio, com a semente antes da virada. Depois de uma escrita nativa a fonte não volta ao
   * legado (só para frente), então o banco das outras provas fica em `canonical`.
   */
  async function onLegacyDatabase(work: () => Promise<void>) {
    const shared = database
    database = await openDatabase()
    try {
      await work()
    } finally {
      const own = database
      database = shared
      await own.close()
    }
  }
  afterAll(async () => {
    await database?.close()
  })
  // Fatos Auth de protocolo identificados: o teste é de SQL/stores, não da emissão da sessão.
  async function fixture(shared = true) {
    const creator = randomUUID(),
      profileId = shared ? creator : randomUUID(),
      authorizer = randomUUID(),
      familyId = randomUUID()
    const child = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: creator,
      authorizerAccountId: authorizer,
      familyId,
      financialOriginAccountId: randomUUID(),
      clock,
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
    })
    const adult = learningCreationContextFixture({
      kind: 'adult_account',
      accountId: creator,
      role: 'customer',
      clock,
      authCreatedAtUTC6: '2026-10-01T12:00:00.654321Z',
    })
    const payer = child.financialOrigin.accountId
    if (!payer) throw new Error('C factual obrigatório nesta fixture.')
    for (const ref of ['pinta', 'molda', 'estudio-completo'])
      await insertFreeToolLicenseFixture(db(), { payer, ref, at: clock() })
    await insertFreeToolLicenseFixture(db(), { payer: creator, ref: 'adult-pinta', at: clock() })
    // Admit this empty synthetic subject before its current grant; never adopt an old grant by UUID.
    await withLearningStorageWrite(
      db(),
      adult.storage,
      clock,
      async (tx, _identity, _at, budget) => {
        await qualifyCreationSubjectGeneration(tx, adult, true, budget)
      },
    )
    await db()
      .insert(adultJourneyGrants)
      .values({ userId: creator, capability: 'pinta', policyVersion: 1, grantedAt: clock() })
    return { creator, profileId, authorizer, child, adult }
  }
  const command = (name = 'Obra canônica'): LearningCreationUpload => ({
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
    numberedIntent: numberedAcceptanceFixture(),
  })
  const palette = (): LearningCreationUpload => ({
    ...command('Paletas'),
    tool: 'pinta',
    itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
    kind: 'palette-library',
    paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, baseGeneration: null },
  })
  // Recibo de bytes sintético: esta bateria prova persistência e referências, não o R2.
  function studioProof(ticket: StudioSealedTicket): StudioSealedCommitProof {
    return {
      ticket,
      receipt: {
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        nonce: ticket.nonce,
        requirements: ticket.requirements,
        manifestBytes: ticket.bytes,
        gzipSha256: 'b'.repeat(64),
        jsonSha256: 'c'.repeat(64),
      },
      parts: ticket.parts.map((part) => ({
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        hash: part.hash,
        bytes: part.bytes,
        nonce: part.source === 'sealed' ? part.nonce : ticket.nonce,
        gzipSha256: part.source === 'sealed' ? part.gzipSha256 : 'd'.repeat(64),
      })),
    }
  }
  async function failure(run: () => Promise<unknown>) {
    try {
      await run()
      return null
    } catch (error) {
      return error
    }
  }
  test(
    'adulto regular antigo na Kids, adulto canônico e criança igual conservam três pisos e paletas independentes',
    () =>
      onLegacyDatabase(async () => {
        const f = await fixture(),
          legacy = new DrizzleCreationsRepository(db(), 'kids'),
          input = palette()
        // A semente V1 grava com a fonte em `legacy` (o gatilho 0219), antes da virada deste banco.
        {
          const old = await legacy.reserveUpload({
            ...input,
            userId: f.creator,
            accountId: f.creator,
            now: clock(),
          })
          if (!old.ok || !old.paletteTicket)
            throw new Error('A fonte exige ticket real da paleta antiga.')
          // Prova da persistência do protocolo: a verificação de bytes R2 é outra unidade, não um Auth fake.
          expect(
            await legacy.commit({
              userId: f.creator,
              tool: 'pinta',
              itemId: input.itemId,
              revision: old.revision,
              storageRef: 'não usado pelo protocolo de paleta',
              now: clock(),
              limits,
              paletteProof: {
                accountId: f.creator,
                ticket: old.paletteTicket,
                sha256: 'a'.repeat(64),
              },
            }),
          ).toMatchObject({ ok: true })
        }
        await enterCanonicalCreationSource(database.connection)
        const oldRows = await db().select().from(creations).where(eq(creations.userId, f.creator)),
          oldFloors = await db()
            .select()
            .from(creationInventoryFloors)
            .where(eq(creationInventoryFloors.userId, f.creator))
        const childReservation = await native().reserve(f.child, palette()),
          adultReservation = await native().reserve(f.adult, palette())
        if (
          !childReservation.ok ||
          !childReservation.paletteTicket ||
          !adultReservation.ok ||
          !adultReservation.paletteTicket
        )
          throw new Error('As duas identidades reais precisam de intenções distintas.')
        const childTicket = childReservation.paletteTicket,
          adultTicket = adultReservation.paletteTicket
        for (const [context, ownTicket, otherTicket] of [
          [f.child, childTicket, adultTicket],
          [f.adult, adultTicket, childTicket],
        ] as const) {
          expect(
            await native().paletteTicket(context, {
              nonce: ownTicket.nonce,
              revision: ownTicket.revision,
            }),
          ).toMatchObject({ committed: false, ticket: ownTicket })
          expect(
            await failure(() =>
              native().paletteTicket(context, {
                nonce: otherTicket.nonce,
                revision: otherTicket.revision,
              }),
            ),
          ).not.toBeNull()
        }
        expect(
          await native().commit(f.child, {
            tool: 'pinta',
            itemId: input.itemId,
            revision: childReservation.revision,
            limits,
            paletteProof: { ticket: childReservation.paletteTicket, sha256: 'b'.repeat(64) },
          }),
        ).toMatchObject({ ok: true })
        expect(
          await native().commit(f.adult, {
            tool: 'pinta',
            itemId: input.itemId,
            revision: adultReservation.revision,
            limits,
            paletteProof: { ticket: adultReservation.paletteTicket, sha256: 'c'.repeat(64) },
          }),
        ).toMatchObject({ ok: true })
        const heads = await db()
          .select()
          .from(learningCreationInventoryFloors)
          .where(eq(learningCreationInventoryFloors.userId, f.creator))
        expect(new Set(heads.map((h) => h.subjectKind))).toEqual(
          new Set(['adult_account', 'learner_profile']),
        )
        expect(new Set(heads.map((h) => h.paletteGeneration)).size).toBe(2)
        expect(
          await native().paletteTicket(f.child, {
            nonce: childReservation.paletteTicket.nonce,
            revision: 1,
          }),
        ).toMatchObject({ committed: true })
        expect(
          await native().paletteTicket(f.adult, {
            nonce: adultReservation.paletteTicket.nonce,
            revision: 1,
          }),
        ).toMatchObject({ committed: true })
        expect(await db().select().from(creations).where(eq(creations.userId, f.creator))).toEqual(
          oldRows,
        )
        expect(
          await db()
            .select()
            .from(creationInventoryFloors)
            .where(eq(creationInventoryFloors.userId, f.creator)),
        ).toEqual(oldFloors)
        const records = await db()
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.userId, f.creator))
        expect(records).toHaveLength(2)
        expect(new Set(records.map((r) => r.storageRef)).size).toBe(2)
        expect(
          records.every((row) =>
            row.storageRef?.startsWith(`subject-creations/v1/${row.subjectKind}/`),
          ),
        ).toBe(true)
      }),
    120000,
  )
  test(
    'criança sob B ignora cerca do criador A e não lê a obra antiga sem importação explícita',
    () =>
      onLegacyDatabase(async () => {
        const f = await fixture(),
          input = command(),
          legacy = new DrizzleCreationsRepository(db(), 'kids')
        expect(
          await legacy.reserveUpload({
            ...input,
            userId: f.creator,
            accountId: f.creator,
            now: clock(),
          }),
        ).toMatchObject({ ok: true })
        await enterCanonicalCreationSource(database.connection)
        await db()
          .insert(accountDeletionFences)
          .values({ accountId: f.creator, createdAt: clock() })
        expect(await native().get(f.child, { tool: input.tool, itemId: input.itemId })).toBeNull()
        expect(await native().reserve(f.child, input)).toMatchObject({ ok: true })
        expect(
          await native().get(f.child, { tool: input.tool, itemId: input.itemId }),
        ).toMatchObject({
          accountId: f.creator,
          revision: 0,
        })
        expect(
          await db().select().from(creations).where(eq(creations.userId, f.creator)),
        ).toHaveLength(1)
      }),
    120000,
  )
  test('geração Auth divergente é recusada sem adotar o autorizador nem alterar a obra', async () => {
    const f = await fixture(false),
      input = command()
    expect(await native().reserve(f.child, input)).toMatchObject({ ok: true })
    const other = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId: f.profileId,
      creatorAccountSnapshotId: f.creator,
      authorizerAccountId: randomUUID(),
      familyId: randomUUID(),
      financialOriginAccountId: randomUUID(),
      clock,
      authCreatedAtUTC6: '2026-11-01T12:00:00.123457Z',
    })
    expect(
      await failure(() => native().get(other, { tool: input.tool, itemId: input.itemId })),
    ).toBeInstanceOf(CreationSubjectGenerationConflictError)
    expect(await native().get(f.child, { tool: input.tool, itemId: input.itemId })).toMatchObject({
      accountId: f.creator,
      revision: 0,
    })
  })
  test('reserva e quota não materializam fonte legada e usam chave numerada nova por sujeito', async () => {
    const f = await fixture(),
      input = command(),
      repo = native(),
      reserved = await repo.reserve(f.child, input)
    if (!reserved.ok) throw new Error('Reserva canônica esperada.')
    expect(
      await repo.commit(f.child, {
        tool: input.tool,
        itemId: input.itemId,
        revision: reserved.revision,
        limits,
        numberedProof: numberedProofFixture(reserved),
      }),
    ).toMatchObject({ ok: true })
    expect(await repo.usage(f.child)).toMatchObject({ totalBytes: 20, countByTool: { molda: 1 } })
    const row = await repo.get(f.child, { tool: input.tool, itemId: input.itemId })
    expect(row?.storageRef?.startsWith('subject-creations/v1/learner_profile/')).toBe(true)
    expect(
      await db().select().from(creations).where(eq(creations.userId, f.profileId)),
    ).toHaveLength(0)
  })
  test('paleta reclamada para retirada não é promovida; o envio exige uma intenção nova', async () => {
    const f = await fixture(false),
      input = palette(),
      repository = native()
    const reserved = await repository.reserve(f.child, input)
    if (!reserved.ok || !reserved.paletteTicket) throw new Error('Ticket de paleta ausente.')
    const ticket = reserved.paletteTicket
    await db()
      .update(learningPintaCausalObjects)
      .set({ notBefore: new Date(at - 1) })
      .where(eq(learningPintaCausalObjects.userId, f.profileId))
    const retire = new DrizzleCanonicalCreationRetirementRepository(db(), clock)
    expect(await retire.claim(clock(), new Date(at - 600_000))).not.toBeNull()
    expect(await retire.claim(clock(), new Date(at - 600_000))).not.toBeNull()
    expect(
      await failure(() =>
        repository.commit(f.child, {
          tool: 'pinta',
          itemId: input.itemId,
          revision: reserved.revision,
          limits,
          paletteProof: { ticket, sha256: 'd'.repeat(64) },
        }),
      ),
    ).toBeInstanceOf(CreationObjectNotPromotableError)
    expect(await repository.get(f.child, { tool: 'pinta', itemId: input.itemId })).toMatchObject({
      revision: 0,
      storageRef: null,
    })
  })
  test('Estúdio selado conserva endereços, partes reutilizadas e ACK no namespace do perfil', async () => {
    const f = await fixture(),
      repository = native(),
      hash = 'a'.repeat(64),
      requirements: StudioSealedRequirements = {
        envelopeVersion: 2,
        projectFormat: 2,
        materials: 'legacy',
      },
      input: LearningCreationUpload = {
        ...command(),
        tool: 'studio',
        kind: 'classic',
        formatVersion: 2,
        parts: [{ hash, bytes: 7 }],
        studioSeal: {
          protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
          baseGeneration: null,
          requirements,
        },
      }
    const first = await repository.reserve(f.child, input)
    if (!first.ok || !first.studioSealTicket) throw new Error('Ticket do Estúdio ausente.')
    const lookup = {
      itemId: input.itemId,
      nonce: first.studioSealTicket.nonce,
      revision: first.revision,
    }
    expect(await repository.studioTicket(f.child, lookup)).toEqual({
      committed: false,
      ticket: first.studioSealTicket,
    })
    expect(await failure(() => repository.studioTicket(f.adult, lookup))).not.toBeNull()
    expect(
      await failure(() => repository.studioTicket(f.child, { ...lookup, nonce: randomUUID() })),
    ).not.toBeNull()
    const proof = studioProof(first.studioSealTicket),
      commit = {
        tool: 'studio' as const,
        itemId: input.itemId,
        revision: first.revision,
        limits,
        studioProof: proof,
      },
      saved = await repository.commit(f.child, commit)
    if (!saved.ok || !saved.studioSeal) throw new Error('Recibo do Estúdio ausente.')
    expect(saved.studioSeal.studioHead.revision).toBe(1)
    expect(await repository.commit(f.child, commit)).toMatchObject({
      ok: true,
      alreadyCommitted: true,
    })
    const item = await repository.get(f.child, { tool: 'studio', itemId: input.itemId })
    expect(item?.storageRef).toContain(
      `subject-creations/v1/learner_profile/creations/${f.profileId}/studio/`,
    )
    expect(item?.parts).toHaveLength(1)
    const second = await repository.reserve(f.child, {
      ...input,
      baseRevision: 1,
      studioSeal: {
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        baseGeneration: saved.studioSeal.studioHead.generation,
        requirements,
      },
    })
    if (!second.ok || !second.studioSealTicket) throw new Error('Segundo ticket ausente.')
    expect(second.studioSealTicket.parts[0]?.source).toBe('sealed')
    expect(
      await repository.commit(f.child, {
        ...commit,
        revision: second.revision,
        studioProof: studioProof(second.studioSealTicket),
      }),
    ).toMatchObject({ ok: true, alreadyCommitted: false })
    expect(
      (await repository.get(f.child, { tool: 'studio', itemId: input.itemId }))?.parts,
    ).toEqual(item?.parts)
  })
  test('prazo original durante INSERT reverte índice, objetos e perfil materializado', async () => {
    const f = await fixture(false),
      started = Date.now(),
      liveClock = () => new Date(at + Date.now() - started),
      name = `canonical_creation_expiry_${randomUUID().replaceAll('-', '')}`
    const context = learningCreationContextFixture({
      kind: 'learner_profile',
      profileId: f.profileId,
      creatorAccountSnapshotId: f.creator,
      authorizerAccountId: f.authorizer,
      familyId: randomUUID(),
      financialOriginAccountId: f.child.financialOrigin.accountId,
      clock: liveClock,
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
    })
    context.restrictUntil(new Date(at + 100).toISOString())
    await database.connection.sql.unsafe(
      `create function public.${name}() returns trigger language plpgsql as $$ begin if NEW.subject_id='${f.profileId}'::uuid then perform pg_sleep(0.2); end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      `create trigger ${name} before insert on members.learning_creations for each row execute function public.${name}()`,
    )
    try {
      expect(await failure(() => native(liveClock).reserve(context, palette()))).toBeInstanceOf(
        LearningIdentityUnavailableError,
      )
      expect(
        await db()
          .select()
          .from(learningCreations)
          .where(eq(learningCreations.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(learningPintaCausalObjects)
          .where(eq(learningPintaCausalObjects.userId, f.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.profileId)),
      ).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe(`drop trigger ${name} on members.learning_creations`)
      await database.connection.sql.unsafe(`drop function public.${name}()`)
    }
  })
  test(
    'a mesma primitiva de época mantém bigint e não incrementa o piso de outro sujeito ou da fonte',
    () =>
      onLegacyDatabase(async () => {
        const f = await fixture(),
          oldActor = { userId: f.creator, accountId: f.creator, audience: 'kids' as const }
        // A primitiva grava direto (sem a régua dos transportes): o V1 só com a fonte em `legacy`,
        // antes da virada deste banco.
        expect(await bumpPintaEpoch(db(), oldActor, true, 6)).toBe(1n)
        await enterCanonicalCreationSource(database.connection)
        const advance = (context: LearningCreationContext) =>
          withLearningStorageWrite(
            db(),
            context.storage,
            clock,
            async (tx, identity, _at, budget) => {
              await qualifyCreationSubjectGeneration(tx, context, true, budget)
              return bumpPintaEpoch(
                tx,
                {
                  ...learningSubjectCoordinates(identity),
                  audience: learningAudience(identity.kind),
                },
                true,
                6,
                canonicalCreationSqlStore(identity),
              )
            },
          )
        expect(await advance(f.child)).toBe(1n)
        expect(await advance(f.child)).toBe(2n)
        expect(await advance(f.adult)).toBe(1n)
        const old = await db()
          .select()
          .from(creationInventoryFloors)
          .where(eq(creationInventoryFloors.userId, f.creator))
        expect(old).toHaveLength(1)
        expect(old[0]?.graphEpoch).toBe(1n)
        const canonical = await db()
          .select()
          .from(learningCreationInventoryFloors)
          .where(eq(learningCreationInventoryFloors.userId, f.creator))
        expect(canonical.find((row) => row.subjectKind === 'learner_profile')?.graphEpoch).toBe(2n)
        expect(canonical.find((row) => row.subjectKind === 'adult_account')?.graphEpoch).toBe(1n)
      }),
    120000,
  )
})
