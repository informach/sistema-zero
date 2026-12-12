/** SQL real; frames Auth declarados de contrato. O probe de produtores reais é separado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { FreeToolAccessUnavailableError } from '../../src/domain/creations/authorized-free-tool-context'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { qualifyCreationSubjectGeneration } from '../../src/infrastructure/persistence/drizzle/creation-subject-generation'
import { DrizzleFreeToolAccessReader } from '../../src/infrastructure/persistence/drizzle/free-tool-access.reader'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import {
  accessGrantSources,
  accessGrants,
  adultJourneyGrants,
  ageBandToolPolicy,
  canonicalLearnerProfiles,
  creationSubjectGenerations,
  entitlements,
  learnerBandSnapshots,
  parentControls,
  usageTimeDays,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-04-01T12:00:00.000Z'),
  clock = () => new Date(base)
describe.skipIf(!accessRightsDatabaseUrl)(
  'ferramentas livres: licença V1 por origem factual',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    function service(source: ReturnType<typeof freeToolActorFixture>, time = clock) {
      const reader = new DrizzleFreeToolAccessReader(db(), time)
      return new FreeToolAccessService({
        actors: { resolve: async () => source },
        reader,
        subjects: reader,
        shadow: { observeTools: () => {} },
        clock: time,
      })
    }
    /** Nas provas de fatos atuais, a geração é aceita em estado vazio ANTES de gravar esses fatos.
     * Não adota histórico, não usa INSERT direto e não altera o teste negativo de geração. */
    async function beginGeneration(source: ReturnType<typeof freeToolActorFixture>) {
      const context = LearningCreationContext.capture(source, clock)
      await withLearningStorageWrite(db(), context.storage, clock, (tx, _identity, _at, budget) =>
        qualifyCreationSubjectGeneration(tx, context, true, budget),
      )
    }
    function request(source: ReturnType<typeof freeToolActorFixture>, operation = 'inspect') {
      return {
        purpose: 'free_tool_access_v1',
        actor: source.actor,
        selection: {
          resource: { kind: 'free_tool', tool: 'pinta' },
          operation,
          catalogAudience: source.kind === 'adult_account' ? 'adult' : 'kids',
        },
      }
    }
    async function grant(
      owner: string,
      ref: string | null,
      accessType: 'community' | 'course' | 'all_kids_courses' = 'community',
      options: { expiresAt?: Date; code?: boolean } = {},
    ) {
      const id = randomUUID(),
        productId = randomUUID()
      await db()
        .insert(entitlements)
        .values({
          id,
          userId: owner,
          productId,
          productKind: 'content',
          accessType,
          courseRef: ref,
          sourceKind: 'manual',
          sourceId: `fixture:${id}`,
          idempotencyKey: id,
          snapshot: {
            offerId: id,
            offerSlug: options.code ? 'plano-familia-codigo-anual' : 'fixture',
            productId,
            sku: ref ?? 'curso',
            name: 'Produto QA',
            kind: 'content',
            accessType,
            courseRef: ref,
            fulfillment: null,
            resolvedAt: clock().toISOString(),
          },
          grantedAt: clock(),
          expiresAt: options.expiresAt ?? null,
          createdAt: clock(),
          updatedAt: clock(),
        })
      return id
    }
    const failure = (promise: Promise<unknown>) =>
      promise.then(
        () => null,
        (error: unknown) => error,
      )
    test('filho da equipe dispensa licença, conserva namespace e respeita o limite dos pais', async () => {
      const source = freeToolActorFixture({ clock, teamRole: 'admin', allocationRequired: true })
      if (source.kind !== 'learner_profile') throw Error('Perfil esperado')
      await beginGeneration(source)
      for (const tool of ['pinta', 'molda', 'studio', 'pensa'] as const) {
        const query = request(source)
        query.selection.resource.tool = tool
        const result = await service(source).inspect(query)
        expect(result.view).toMatchObject({ canReserve: true, blockedBy: null })
        expect(result.readReceipt.identity.kind).toBe('learner_profile')
      }
      await db().insert(parentControls).values({
        userId: source.identity.profileId,
        dailyLimitMinutes: 15,
        aiChat: false,
        updatedBy: source.authorizerAccountId,
        updatedAt: clock(),
      })
      await db()
        .insert(usageTimeDays)
        .values({
          userId: source.identity.profileId,
          accountId: IdentityUuidSchema.parse(source.identity.creatorAccountSnapshotId),
          day: '2027-04-01',
          seconds: 900,
          updatedAt: clock(),
        })
      expect((await service(source).inspect(request(source))).view).toMatchObject({
        canReserve: false,
        blockedBy: 'daily_limit',
      })
    })
    test('consulta da reserva nativa não toma locks de escrita em transação somente leitura', async () => {
      const source = freeToolActorFixture({ clock, allocationRequired: true }),
        id = randomUUID()
      if (source.identity.kind !== 'learner_profile') throw new Error('Perfil sintético ausente.')
      const profileId = source.identity.profileId
      await beginGeneration(source)
      // Concessão manual declarada só neste banco descartável; não há cobrança nem aceite humano.
      await db().insert(accessGrantSources).values({
        kind: 'manual',
        id,
        version: 1,
        state: 'confirmed',
        beneficiaryKind: 'profile',
        beneficiaryId: profileId,
        profileCapacity: null,
        updatedAt: clock(),
      })
      await db()
        .insert(accessGrants)
        .values({
          id: randomUUID(),
          sourceKind: 'manual',
          sourceId: id,
          sourceVersion: 1,
          beneficiaryKind: 'profile',
          beneficiaryId: profileId,
          resource: { kind: 'free_tool', tool: 'pinta' },
          actions: ['start', 'read'],
          startsAt: new Date(base - 1000),
          endsAt: null,
          policyVersion: 'test-native',
          status: 'active',
        })
      await db().insert(learnerBandSnapshots).values({
        profileId,
        band: 'realizador',
        ageBand: 'realizador',
        source: 'age',
        computedOn: '2027-04-01',
        updatedAt: clock(),
      })
      expect((await service(source).authorize(request(source, 'reserve'))).view.canReserve).toBe(
        true,
      )
    })
    test('P/A/B/C distintos: somente matrícula real de C abre; GET não materializa identidade', async () => {
      const source = freeToolActorFixture({ clock }),
        payer = source.financialOrigin.accountId
      if (source.kind !== 'learner_profile' || !payer)
        throw new Error('Fixture precisa de C factual.')
      expect(
        new Set([
          source.identity.profileId,
          source.identity.creatorAccountSnapshotId,
          source.authorizerAccountId,
          payer,
        ]).size,
      ).toBe(4)
      await grant(IdentityUuidSchema.parse(source.identity.creatorAccountSnapshotId), 'pinta')
      await grant(source.authorizerAccountId, 'pinta')
      expect((await service(source).inspect(request(source))).view).toMatchObject({
        canReserve: false,
        blockedBy: 'license',
      })
      await grant(payer, 'pinta', 'course')
      expect((await service(source).inspect(request(source))).view.canReserve).toBe(true)
      expect(
        await db()
          .select()
          .from(creationSubjectGenerations)
          .where(eq(creationSubjectGenerations.subjectId, source.identity.profileId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, source.identity.profileId)),
      ).toHaveLength(0)
    })
    test('C null não herda matrícula de A/B, master nem Mural visitante viram ferramenta', async () => {
      const missing = freeToolActorFixture({ clock, payer: null })
      if (missing.kind !== 'learner_profile') throw new Error('Perfil esperado.')
      await grant(IdentityUuidSchema.parse(missing.identity.creatorAccountSnapshotId), 'pinta')
      expect((await service(missing).inspect(request(missing))).view.canReserve).toBe(false)
      const source = freeToolActorFixture({ clock }),
        payer = source.financialOrigin.accountId
      if (!payer) throw new Error('C ausente.')
      await grant(payer, null, 'all_kids_courses')
      await grant(payer, 'mural-dos-criadores-visitante')
      expect((await service(source).inspect(request(source))).view.canReserve).toBe(false)
    })
    test('código com Pinta real não fecha por fullPlan; aiChat e Clube não são veto de editor', async () => {
      const source = freeToolActorFixture({ clock }),
        payer = source.financialOrigin.accountId
      if (source.kind !== 'learner_profile' || !payer) throw new Error('Perfil/C ausentes.')
      await grant(payer, 'pinta', 'community', { code: true })
      await beginGeneration(source)
      await db().insert(parentControls).values({
        userId: source.identity.profileId,
        aiChat: false,
        clube: false,
        updatedBy: source.authorizerAccountId,
        updatedAt: clock(),
      })
      const reader = new DrizzleFreeToolAccessReader(db(), clock),
        facts = await reader.read(
          source,
          {
            resource: { kind: 'free_tool', tool: 'pinta' },
            operation: 'inspect',
            catalogAudience: 'kids',
          },
          { validUntil: source.validUntil, assertCurrent: source.assertCurrent },
        )
      expect(facts.familyTier).toMatchObject({ fullPlan: false, familyTier: 'plano-pelo-codigo' })
      expect((await service(source).inspect(request(source))).view.canReserve).toBe(true)
    })
    test('limite diário do perfil bloqueia nova reserva, mas não consulta licença na recuperação', async () => {
      const source = freeToolActorFixture({ clock }),
        payer = source.financialOrigin.accountId
      if (source.kind !== 'learner_profile' || !payer) throw new Error('Perfil/C ausentes.')
      await grant(payer, 'pinta')
      await beginGeneration(source)
      await db().insert(parentControls).values({
        userId: source.identity.profileId,
        dailyLimitMinutes: 15,
        updatedBy: source.authorizerAccountId,
        updatedAt: clock(),
      })
      await db()
        .insert(usageTimeDays)
        .values({
          userId: source.identity.profileId,
          accountId: IdentityUuidSchema.parse(source.identity.creatorAccountSnapshotId),
          day: '2027-04-01',
          seconds: 900,
          updatedAt: clock(),
        })
      expect((await service(source).inspect(request(source))).view).toMatchObject({
        blockedBy: 'daily_limit',
        canReserve: false,
      })
      expect((await service(source).inspect(request(source, 'export_own'))).view).toMatchObject({
        mode: 'own_library',
        canReserve: null,
      })
    })
    test('o estudo próprio entre 18 e24 não aplica limite parental, preservando a fonte financeira', async () => {
      const source = freeToolActorFixture({ clock, adultSelf: true }),
        payer = source.financialOrigin.accountId
      if (source.kind !== 'learner_profile' || !payer) throw new Error('Perfil/C ausentes.')
      await grant(payer, 'pinta')
      await beginGeneration(source)
      await db().insert(parentControls).values({
        userId: source.identity.profileId,
        dailyLimitMinutes: 15,
        updatedBy: source.authorizerAccountId,
        updatedAt: clock(),
      })
      await db()
        .insert(usageTimeDays)
        .values({
          userId: source.identity.profileId,
          accountId: IdentityUuidSchema.parse(source.identity.creatorAccountSnapshotId),
          day: '2027-04-01',
          seconds: 86400,
          updatedAt: clock(),
        })
      expect((await service(source).inspect(request(source))).view).toMatchObject({
        canReserve: true,
        blockedBy: null,
      })
    })
    test('adulto não herda controles do perfil de UUID igual; a ferramenta vem da faixa Realizador ∪ o já ganho, sem gravar', async () => {
      const id = randomUUID(),
        source = freeToolActorFixture({ clock, kind: 'adult_account', subjectId: id })
      await grant(id, 'adult-pinta')
      await db()
        .insert(parentControls)
        .values({ userId: id, dailyLimitMinutes: 15, updatedBy: id, updatedAt: clock() })
      await db().insert(usageTimeDays).values({
        userId: id,
        accountId: randomUUID(),
        day: '2027-04-01',
        seconds: 86400,
        updatedAt: clock(),
      })
      // Lote FA: a política padrão do Realizador tem o Pinta; os controles do perfil não valem.
      expect((await service(source).inspect(request(source))).view.canReserve).toBe(true)
      // A política da faixa sem o Pinta recusa, pela mesma regra do `ToolAccessService`.
      await db()
        .insert(ageBandToolPolicy)
        .values({ band: 'realizador', capabilities: ['studio'], updatedBy: id, updatedAt: clock() })
      try {
        expect((await service(source).inspect(request(source))).view).toMatchObject({
          canReserve: false,
          blockedBy: 'journey',
        })
        // O que a Jornada adulta já tinha dado continua valendo (nunca retirado) e nada é gravado.
        await beginGeneration(source)
        await db()
          .insert(adultJourneyGrants)
          .values({ userId: id, capability: 'pinta', policyVersion: 1, grantedAt: clock() })
        expect((await service(source).inspect(request(source))).view.canReserve).toBe(true)
        expect(
          await db().select().from(adultJourneyGrants).where(eq(adultJourneyGrants.userId, id)),
        ).toHaveLength(1)
      } finally {
        await db().delete(ageBandToolPolicy).where(eq(ageBandToolPolicy.band, 'realizador'))
      }
    })
    test('geração divergente impede recuperação; expiração comercial limita o recibo', async () => {
      let time = base
      const now = () => new Date(time),
        source = freeToolActorFixture({ clock: now }),
        payer = source.financialOrigin.accountId
      if (!payer) throw new Error('C ausente.')
      await grant(payer, 'pinta', 'community', { expiresAt: new Date(base + 100) })
      const result = await service(source, now).authorize(request(source, 'reserve'))
      expect(result.privateReadReceipt().validUntil).toBe(new Date(base + 100).toISOString())
      time = base + 100
      expect(() => result.assertCurrent()).toThrow(FreeToolAccessUnavailableError)
      const other = freeToolActorFixture({ clock })
      await insertCreationSubjectGenerationFixture(db(), {
        identity: other.identity,
        authCreatedAtUTC6: '2020-01-01T00:00:00.123457Z',
        acceptedAt: clock(),
      })
      expect(await failure(service(other).inspect(request(other, 'read_own')))).toBeInstanceOf(
        FreeToolAccessUnavailableError,
      )
    })
    test('SELECT real bloqueado cancela na janela original sem divulgar SQL ou transformar em ausência', async () => {
      let release = () => {},
        arrive = () => {}
      const barrier = new Promise<void>((resolve) => {
          release = resolve
        }),
        arrived = new Promise<void>((resolve) => {
          arrive = resolve
        }),
        holder = db().transaction(async (tx) => {
          await tx.execute(sql`lock table members.entitlements in access exclusive mode`)
          arrive()
          await barrier
        })
      let pending: Promise<unknown> | undefined
      try {
        await Promise.race([
          arrived,
          holder.then(() => {
            throw new Error('Barreira ausente.')
          }),
        ])
        const started = Date.now(),
          now = () => new Date(base + Date.now() - started),
          source = freeToolActorFixture({ clock: now })
        pending = failure(service(source, now).inspect(request(source)))
        const error = await pending
        expect(error).toBeInstanceOf(FreeToolAccessUnavailableError)
        expect(error).not.toHaveProperty('cause')
        expect(JSON.stringify(error)).not.toMatch(/select|params|query/)
      } finally {
        release()
        await holder
        await pending
      }
    }, 10000)
  },
)
