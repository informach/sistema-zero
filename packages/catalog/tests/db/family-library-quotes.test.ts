import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { createActivityLibrary } from '../../../members/src/activity-library.composition'
import { DrizzleActivityLibraryRepository } from '../../../members/src/infrastructure/persistence/drizzle/activity-library.repository'
import { activityLibraryInternalRoutes } from '../../../members/src/interfaces/http/routes/activity-library.routes'
import { openAccessRightsDatabase } from '../../../members/tests/db/access-rights-database'
import { activityLibraryFixture } from '../../../members/tests/support/activity-library-fixture'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { FamilyLibrarySourceUnavailableError } from '../../src/domain/pricing/family-library-source.errors'
import { FamilyPricingError } from '../../src/domain/pricing/family-price-revision'
import { familyPricingSource } from '../../src/domain/pricing/pricing-table'
import { MembersLibraryDirectoryHttpClient } from '../../src/infrastructure/gateways/members-library-directory.client'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import {
  familyPricingQuotes,
  offers,
  products,
} from '../../src/infrastructure/persistence/drizzle/schema'

const configured = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configured)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatória.')
describe.skipIf(!configured)(
  'biblioteca aberta: quote/claim Catalog com fonte Members real',
  () => {
    const base = new Date('2027-01-10T15:00:00Z'),
      token = 'fixture-commercial-library-token',
      dbName = `family_pricing_library_${randomUUID().replaceAll('-', '')}`
    let now = base.getTime()
    const clock = () => new Date(now),
      failure = (work: Promise<unknown>) =>
        work.then(
          () => null,
          (error: unknown) => error,
        )
    let memberDb: Awaited<ReturnType<typeof openAccessRightsDatabase>> | undefined,
      catalogDb: ReturnType<typeof createDbConnection> | undefined,
      admin: ReturnType<typeof postgres> | undefined,
      stopServer: (() => Promise<unknown>) | undefined,
      memberPort: number | undefined,
      created = false
    beforeAll(async () => {
      if (!configured) throw new Error('Banco ausente.')
      const url = new URL(configured)
      if (
        !['127.0.0.1', 'localhost'].includes(url.hostname) ||
        !['/fase1_auth', '/sistemazero'].includes(url.pathname)
      )
        throw new Error('A prova exige banco local descartável identificado.')
      memberDb = await openAccessRightsDatabase(configured)
      url.pathname = '/postgres'
      admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
      await admin.unsafe(`create database "${dbName}"`)
      created = true
      url.pathname = `/${dbName}`
      catalogDb = createDbConnection(url.toString(), { max: 5 })
      await migrate(catalogDb.db, {
        migrationsFolder: path.join(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsTable: 'catalog_migrations',
        migrationsSchema: 'drizzle',
      })
      const deps = createActivityLibrary({
        db: memberDb.connection.db,
        clock,
        env: { INTERNAL_API_TOKEN: token },
        access: {
          decide: async () => {
            throw new Error('O diretório não decide acesso.')
          },
        },
      })
      const server = new Elysia()
        .use(activityLibraryInternalRoutes(deps.httpDeps.activityLibraryInternal))
        .listen({ hostname: '127.0.0.1', port: 0 })
      if (!server.server || typeof server.server.port !== 'number')
        throw new Error('Servidor sem porta TCP.')
      memberPort = server.server.port
      // Fecha também keep-alive: a prova de queda não pode continuar usando uma conexão já aceita.
      stopServer = () => server.stop(true)
    }, 60_000)
    afterAll(async () => {
      const errors: unknown[] = [],
        attempt = async (work: () => Promise<unknown>) => {
          try {
            await work()
          } catch (error) {
            errors.push(error)
          }
        }
      await attempt(async () => {
        const stop = stopServer
        stopServer = undefined
        await stop?.()
      })
      await attempt(async () => {
        await catalogDb?.close()
      })
      await attempt(async () => {
        await memberDb?.close()
      })
      await attempt(async () => {
        if (created && admin) await admin.unsafe(`drop database "${dbName}"`)
      })
      await attempt(async () => {
        await admin?.end({ timeout: 2 })
      })
      if (errors.length)
        throw new AggregateError(errors, 'Falha na limpeza dos bancos da prova comercial.')
    })
    async function fixture() {
      now = base.getTime()
      if (!memberDb || !catalogDb || memberPort === undefined)
        throw new Error('Fixture não iniciada.')
      const author = randomUUID(),
        repo = new DrizzleActivityLibraryRepository(memberDb.connection.db, clock),
        authoring = activityLibraryFixture(repo, {
          author,
          reviewer: randomUUID(),
        }),
        published = await authoring.publishedLibrary(),
        library = await repo.updateLibrary(author, {
          requestId: randomUUID(),
          libraryId: published.library.id,
          expectedVersion: published.library.version,
          title: 'Matemática para construir',
          description: 'Acervo sintético.',
          curriculumFramework: 'BNCC',
        }),
        directory = new MembersLibraryDirectoryHttpClient(
          { baseUrl: `http://127.0.0.1:${memberPort}`, internalToken: token },
          clock,
        ),
        proof = await directory.read({ by: 'id', values: [library.id] }),
        identity = proof.answer.entries[0]?.library
      if (!identity) throw new Error('Biblioteca real não foi localizada.')
      const repository = new DrizzleFamilyPricingRepository(catalogDb.db, {
          librarySales: 'legacy',
          newId: () => randomUUID(),
          quoteTtlSeconds: 900,
          checkoutTermsVersion: 'fixture-checkout-v1',
          libraryDirectory: directory,
        }),
        service = new FamilyPricingService(repository, clock, false),
        command = {
          operationId: randomUUID(),
          actorUserId: author,
          expectedSourceSha256: familyPricingSource().sourceSha256,
          librarySelection: { libraryId: library.id, expectedFingerprint: identity.fingerprint },
        }
      return {
        repo,
        author,
        authoring,
        library,
        identity,
        directory,
        repository,
        service,
        command,
        db: catalogDb.db,
      }
    }
    async function sellingFixture(period: 'mensal' | '12-meses' = 'mensal') {
      const f = await fixture(),
        receipt = await f.service.prepareCatalog(f.command)
      const offer = receipt.offers.find((row) => row.code.endsWith(`-${period}-v2`))
      if (!offer) throw new Error('Oferta mensal ausente.')
      const revision = await f.service.createDraft({
        revisionId: randomUUID(),
        offerId: offer.id,
        expectedPreviousRevision: 0,
        sourceCode: offer.code,
        actorUserId: f.author,
        guaranteeDays: 7,
        terms: {
          version: 'fixture-library-quote-v1',
          sha256: 'a'.repeat(64),
          documentUrl: 'https://terms.example.invalid/quote',
        },
      })
      const register = (kind: 'pricing' | 'delivery_qualification') =>
        f.service.registerApproval({
          approvalId: randomUUID(),
          kind,
          scope: 'homologation',
          revisionIds: [revision.id],
          actorUserId: f.author,
          documentUrl: 'https://approval.example.invalid/quote',
          documentSha256: 'b'.repeat(64),
        })
      const pricing = await register('pricing'),
        delivery = await register('delivery_qualification')
      await f.service.publish({
        operationId: randomUUID(),
        revisionId: revision.id,
        expectedHeadId: null,
        actorUserId: f.author,
        pricingApprovalRecordRef: pricing.id,
        deliveryQualificationRecordRef: delivery.id,
      })
      // Somente o banco GUID sintético: não habilita venda em ambiente algum.
      await f.db
        .update(products)
        .set({ status: 'active' })
        .where(eq(products.id, revision.productId))
      await f.db.update(offers).set({ status: 'active' }).where(eq(offers.id, offer.id))
      const coverage = () => ({
        asOf: clock().toISOString(),
        activeFamilyPlan: null,
        admittedProfiles: 2,
        gameCoveredProfiles: 0,
        freeToolsCoveredProfiles: 0,
        libraries: [{ library: f.library.slug, coveredProfiles: 0 }],
      })
      const selection = () => ({
        quoteId: randomUUID(),
        checkoutContextId: randomUUID(),
        items: [{ offerId: offer.id, quantity: 1 }],
        coverage: coverage(),
      })
      const archive = () =>
        f.repo.changeLibraryState(f.author, {
          requestId: randomUUID(),
          libraryId: f.library.id,
          expectedVersion: f.library.version,
          action: 'archive',
        })
      return { ...f, offer, revision, coverage, selection, archive, receipt }
    }
    test('assinatura única fecha a vitrine, a cotação nova e a reserva de uma cotação anterior', async () => {
      const f = await sellingFixture()
      const current = new DrizzleFamilyPricingRepository(f.db, {
        newId: () => randomUUID(),
        quoteTtlSeconds: 900,
        checkoutTermsVersion: 'fixture-checkout-v1',
        libraryDirectory: f.directory,
      })
      const sales = new FamilyPricingService(current, clock, true)
      expect((await sales.libraryOffers()).items).toEqual([])
      expect(
        (await sales.libraryOffer({ libraryId: f.library.id, slug: f.library.slug })).item,
      ).toBeNull()
      const command = f.selection()
      expect(await failure(sales.quote(command))).toMatchObject({
        code: 'FAMILY_PRICE_UNAVAILABLE',
      })
      await f.repository.quote(command, clock())
      expect(await failure(sales.quote(command))).toMatchObject({
        code: 'FAMILY_PRICE_UNAVAILABLE',
      })
      const claim = {
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        orderId: randomUUID(),
        coverage: f.coverage(),
      }
      expect(await failure(sales.claim(claim))).toMatchObject({ code: 'FAMILY_PRICE_UNAVAILABLE' })
      // Um recibo já reservado continua idempotente, sem gerar um segundo pedido.
      const previous = await f.repository.claim(claim, clock, true)
      expect(await sales.claim(claim)).toEqual(previous)
    })
    test('vitrine avulsa: só a condição ativa e publicada, com o preço da revisão; pausar tira', async () => {
      const f = await sellingFixture()
      const mine = async () =>
        (await f.service.libraryOffers()).items.filter((item) => item.libraryId === f.library.id)
      // O 12 meses foi preparado e não publicado nem ativado: fica fora.
      expect(await mine()).toEqual([
        {
          libraryId: f.library.id,
          slug: f.library.slug,
          title: f.identity.title,
          mensal: { priceCents: f.revision.draft.schedule.bands[0]?.unitPriceCents ?? -1 },
          anual: null,
        },
      ])
      await f.db.update(offers).set({ status: 'paused' }).where(eq(offers.id, f.offer.id))
      expect(await mine()).toEqual([])
    })
    test('biblioteca arquivada recusa nova cotação apesar do preço publicado e oferta ativa', async () => {
      const f = await sellingFixture()
      await f.archive()
      const result = await failure(f.repository.quote(f.selection(), clock()))
      expect(result).toBeInstanceOf(FamilyPricingError)
      expect(result).toMatchObject({ code: 'FAMILY_PRICE_UNAVAILABLE' })
    })
    test('arquivar depois da cotação recusa nova reserva sem apagar a cotação anterior', async () => {
      const f = await sellingFixture(),
        command = f.selection(),
        quote = await f.repository.quote(command, clock())
      await f.archive()
      const result = await failure(
        f.repository.claim(
          {
            quoteId: command.quoteId,
            checkoutContextId: command.checkoutContextId,
            orderId: randomUUID(),
            coverage: f.coverage(),
          },
          clock,
          true,
        ),
      )
      expect(result).toBeInstanceOf(FamilyPricingError)
      expect(result).toMatchObject({ code: 'FAMILY_PRICE_UNAVAILABLE' })
      expect(await f.repository.quote(command, clock())).toEqual(quote)
    })

    test('mensal e anual de assuntos livres conservam preço, destinos e uma única consulta em lote', async () => {
      const a = await sellingFixture(),
        b = await sellingFixture('12-meses')
      const calls: unknown[] = []
      const repository = new DrizzleFamilyPricingRepository(a.db, {
        librarySales: 'legacy',
        newId: () => randomUUID(),
        quoteTtlSeconds: 900,
        checkoutTermsVersion: 'fixture-checkout-v1',
        libraryDirectory: {
          read: async (query) => {
            calls.push(query)
            return a.directory.read(query)
          },
        },
      })
      const command = {
        ...a.selection(),
        items: [
          { offerId: a.offer.id, quantity: 1 },
          { offerId: b.offer.id, quantity: 1 },
        ],
        coverage: {
          ...a.coverage(),
          libraries: [...a.coverage().libraries, ...b.coverage().libraries],
        },
      }
      const quote = await repository.quote(command, clock())
      expect(quote.snapshot.saleTotalCents).toBe(21890)
      expect(calls).toEqual([{ by: 'id', values: [a.library.id, b.library.id].sort() }])
      expect(
        quote.components.map((component) => component.libraryBinding?.libraryId).sort(),
      ).toEqual([a.library.id, b.library.id].sort())
      const accepted = await repository.claim(
        {
          quoteId: command.quoteId,
          checkoutContextId: command.checkoutContextId,
          orderId: randomUUID(),
          coverage: command.coverage,
        },
        clock,
        true,
      )
      expect(accepted.quote).toEqual(quote)
      expect(calls).toHaveLength(2)
    })
    test('novo acervo e título não mudam preço nem impedem quote e claim do mesmo destino', async () => {
      const f = await sellingFixture()
      await f.authoring.publishApproved(f.library)
      await f.repo.updateLibrary(f.author, {
        requestId: randomUUID(),
        libraryId: f.library.id,
        expectedVersion: f.library.version,
        title: 'Título novo, preço já aceito',
        description: f.library.description,
        curriculumFramework: f.library.curriculumFramework,
      })
      const command = f.selection(),
        quote = await f.repository.quote(command, clock())
      expect(quote.components[0]?.libraryBinding).toEqual({
        libraryId: f.library.id,
        slug: f.library.slug,
      })
      expect(quote.components[0]?.description).toBe(f.revision.description)
      expect(quote.snapshot.saleTotalCents).toBe(1990)
      const accepted = await f.repository.claim(
        {
          quoteId: command.quoteId,
          checkoutContextId: command.checkoutContextId,
          orderId: randomUUID(),
          coverage: f.coverage(),
        },
        clock,
        true,
      )
      expect(accepted.quote).toEqual(quote)
    })
    test('prazo original vencido durante trava SQL não grava quote nem renova a fonte', async () => {
      const f = await sellingFixture(),
        command = f.selection()
      let release = () => {},
        acquired = () => {}
      const held = new Promise<void>((resolve) => {
          release = resolve
        }),
        locked = new Promise<void>((resolve) => {
          acquired = resolve
        })
      const blocker = f.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-price-quote:${command.quoteId}`},0))`,
        )
        acquired()
        await held
      })
      await locked
      const pending = failure(f.repository.quote(command, clock()))
      try {
        let waiting = false
        for (let i = 0; i < 200; i++) {
          const rows = await f.db.execute(
            sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory'`,
          )
          if (rows.length) {
            waiting = true
            break
          }
        }
        expect(waiting).toBe(true)
        now += 2000
      } finally {
        release()
        await blocker
      }
      expect(await pending).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
      expect(
        await f.db
          .select()
          .from(familyPricingQuotes)
          .where(eq(familyPricingQuotes.id, command.quoteId)),
      ).toHaveLength(0)
    })
    test('mudança de head entre a fonte HTTP e o lock recusa quote sem reprecificar silenciosamente', async () => {
      const f = await sellingFixture(),
        command = f.selection()
      let observed = () => {},
        release = () => {}
      const seen = new Promise<void>((resolve) => {
          observed = resolve
        }),
        held = new Promise<void>((resolve) => {
          release = resolve
        })
      const repository = new DrizzleFamilyPricingRepository(f.db, {
        librarySales: 'legacy',
        newId: () => randomUUID(),
        quoteTtlSeconds: 900,
        checkoutTermsVersion: 'fixture-checkout-v1',
        libraryDirectory: {
          read: async (query) => {
            const proof = await f.directory.read(query)
            observed()
            await held
            return proof
          },
        },
      })
      const pending = failure(repository.quote(command, clock()))
      try {
        await seen
        const next = await f.service.createDraft({
          revisionId: randomUUID(),
          offerId: f.offer.id,
          expectedPreviousRevision: 1,
          sourceCode: f.offer.code,
          actorUserId: f.author,
          guaranteeDays: 7,
          terms: f.revision.terms,
        })
        const register = (kind: 'pricing' | 'delivery_qualification') =>
          f.service.registerApproval({
            approvalId: randomUUID(),
            kind,
            scope: 'homologation',
            revisionIds: [next.id],
            actorUserId: f.author,
            documentUrl: 'https://approval.example.invalid/head',
            documentSha256: 'e'.repeat(64),
          })
        const pricing = await register('pricing'),
          delivery = await register('delivery_qualification')
        await f.service.publish({
          operationId: randomUUID(),
          actorUserId: f.author,
          revisionId: next.id,
          expectedHeadId: f.revision.id,
          pricingApprovalRecordRef: pricing.id,
          deliveryQualificationRecordRef: delivery.id,
        })
      } finally {
        release()
      }
      expect(await pending).toMatchObject({ code: 'FAMILY_PRICE_CONFLICT' })
      expect(
        await f.db
          .select()
          .from(familyPricingQuotes)
          .where(eq(familyPricingQuotes.id, command.quoteId)),
      ).toHaveLength(0)
      expect((await f.repository.quote(command, clock())).components[0]?.offerRevision).toBe(2)
    })
    test('período da fonte também limita a reserva: lock vencido não cria claim', async () => {
      const f = await sellingFixture(),
        command = f.selection(),
        quote = await f.repository.quote(command, clock()),
        orderId = randomUUID()
      let release = () => {},
        acquired = () => {}
      const held = new Promise<void>((resolve) => {
          release = resolve
        }),
        locked = new Promise<void>((resolve) => {
          acquired = resolve
        })
      const blocker = f.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`family-price-order:${orderId}`},0))`,
        )
        acquired()
        await held
      })
      await locked
      const pending = failure(
        f.repository.claim(
          {
            quoteId: command.quoteId,
            checkoutContextId: command.checkoutContextId,
            orderId,
            coverage: f.coverage(),
          },
          clock,
          true,
        ),
      )
      try {
        let waiting = false
        for (let i = 0; i < 200; i++) {
          const rows = await f.db.execute(
            sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory'`,
          )
          if (rows.length) {
            waiting = true
            break
          }
        }
        expect(waiting).toBe(true)
        now += 2000
      } finally {
        release()
        await blocker
      }
      expect(await pending).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
      const [row] = await f.db
        .select()
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, command.quoteId))
      expect(row?.claimedOrderId).toBeNull()
      expect(row?.document).toEqual(quote)
    })
    test('relógio é relido após RPC: fim da quote durante consulta não permite nova reserva', async () => {
      const f = await sellingFixture()
      await f.db
        .update(offers)
        .set({ availableUntil: new Date(now + 500) })
        .where(eq(offers.id, f.offer.id))
      const command = f.selection()
      await f.repository.quote(command, clock())
      const repository = new DrizzleFamilyPricingRepository(f.db, {
        librarySales: 'legacy',
        newId: () => randomUUID(),
        quoteTtlSeconds: 900,
        checkoutTermsVersion: 'fixture-checkout-v1',
        libraryDirectory: {
          read: async (query) => {
            const proof = await f.directory.read(query)
            now += 500
            return proof
          },
        },
      })
      expect(
        await failure(
          repository.claim(
            {
              quoteId: command.quoteId,
              checkoutContextId: command.checkoutContextId,
              orderId: randomUUID(),
              coverage: f.coverage(),
            },
            clock,
            true,
          ),
        ),
      ).toMatchObject({ code: 'FAMILY_QUOTE_EXPIRED' })
    })
    test('fim da quote dentro do UPDATE SQL reverte a reserva mesmo com lease de biblioteca vigente', async () => {
      const f = await sellingFixture()
      await f.db
        .update(offers)
        .set({ availableUntil: new Date(now + 500) })
        .where(eq(offers.id, f.offer.id))
      const command = f.selection()
      await f.repository.quote(command, clock())
      await f.db.execute(sql`create function catalog.fixture_claim_final_expiry() returns trigger language plpgsql as $$
        begin perform pg_advisory_xact_lock(hashtextextended('family-library-claim-final-expiry',0));return NEW;end $$`)
      await f.db.execute(
        sql`create trigger fixture_claim_final_expiry before update on catalog.family_pricing_quotes for each row execute function catalog.fixture_claim_final_expiry()`,
      )
      let release = () => {},
        acquired = () => {}
      const held = new Promise<void>((resolve) => {
          release = resolve
        }),
        locked = new Promise<void>((resolve) => {
          acquired = resolve
        })
      const blocker = f.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('family-library-claim-final-expiry',0))`,
        )
        acquired()
        await held
      })
      await locked
      const pending = failure(
        f.repository.claim(
          {
            quoteId: command.quoteId,
            checkoutContextId: command.checkoutContextId,
            orderId: randomUUID(),
            coverage: f.coverage(),
          },
          clock,
          true,
        ),
      )
      try {
        try {
          let waiting = false
          for (let i = 0; i < 200; i++) {
            const rows = await f.db.execute(
              sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='advisory'`,
            )
            if (rows.length) {
              waiting = true
              break
            }
          }
          expect(waiting).toBe(true)
          now += 500
        } finally {
          release()
          await blocker
        }
        expect(await pending).toMatchObject({ code: 'FAMILY_QUOTE_EXPIRED' })
        const [row] = await f.db
          .select()
          .from(familyPricingQuotes)
          .where(eq(familyPricingQuotes.id, command.quoteId))
        expect(row?.claimedOrderId).toBeNull()
      } finally {
        await pending
        await f.db.execute(
          sql`drop trigger fixture_claim_final_expiry on catalog.family_pricing_quotes`,
        )
        await f.db.execute(sql`drop function catalog.fixture_claim_final_expiry()`)
      }
    })
    test('shape histórico sem binding continua lido e reservado sem regravar o documento', async () => {
      const f = await sellingFixture(),
        command = f.selection(),
        quote = await f.repository.quote(command, clock())
      // Apenas fixture sintética do contrato anterior; não qualifica nem migra uma coorte real.
      const historical = {
        ...quote,
        components: quote.components.map((component) => {
          const copy = { ...component }
          delete copy.libraryBinding
          return copy
        }),
      }
      await f.db
        .update(familyPricingQuotes)
        .set({ document: historical })
        .where(eq(familyPricingQuotes.id, command.quoteId))
      expect(await f.repository.quote(command, clock())).toEqual(historical)
      expect(
        (
          await f.repository.claim(
            {
              quoteId: command.quoteId,
              checkoutContextId: command.checkoutContextId,
              orderId: randomUUID(),
              coverage: f.coverage(),
            },
            clock,
            true,
          )
        ).quote,
      ).toEqual(historical)
      const [row] = await f.db
        .select()
        .from(familyPricingQuotes)
        .where(eq(familyPricingQuotes.id, command.quoteId))
      expect(row?.document).toEqual(historical)
    })
    test('reserva aceita e cotação persistida sobrevivem ao arquivo e à queda real sem liberar compra nova', async () => {
      const f = await sellingFixture(),
        command = f.selection(),
        unclaimed = f.selection()
      const original = await f.repository.quote(command, clock())
      await f.repository.quote(unclaimed, clock())
      const claim = {
        quoteId: command.quoteId,
        checkoutContextId: command.checkoutContextId,
        orderId: randomUUID(),
        coverage: f.coverage(),
      }
      const accepted = await f.repository.claim(claim, clock, true)
      await f.archive()
      const stop = stopServer
      stopServer = undefined
      await stop?.()
      expect(await f.repository.quote(command, clock())).toEqual(original)
      expect(await f.repository.claim(claim, clock, false)).toEqual(accepted)
      expect(await failure(f.repository.quote(f.selection(), clock()))).toBeInstanceOf(
        FamilyLibrarySourceUnavailableError,
      )
      expect(
        await failure(
          f.repository.claim(
            {
              ...claim,
              quoteId: unclaimed.quoteId,
              checkoutContextId: unclaimed.checkoutContextId,
              orderId: randomUUID(),
            },
            clock,
            true,
          ),
        ),
      ).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
      now += 86_400_000
      expect(await f.repository.claim(claim, clock, false)).toEqual(accepted)
      expect(
        (
          await f.repository.scope({
            quoteId: command.quoteId,
            checkoutContextId: command.checkoutContextId,
          })
        ).libraries,
      ).toEqual([f.library.slug])
    })
  },
)
