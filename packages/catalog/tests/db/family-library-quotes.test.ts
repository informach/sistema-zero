import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  FamilyCatalogPreparationSchema,
  FamilyCatalogSourceViewSchema,
} from '@sistemazero/core/family-commerce'
import { createLogger } from '@sistemazero/core/logging'
import { eq, inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { createActivityLibrary } from '../../../members/src/activity-library.composition'
import { DrizzleActivityLibraryRepository } from '../../../members/src/infrastructure/persistence/drizzle/activity-library.repository'
import { activityLibraryInternalRoutes } from '../../../members/src/interfaces/http/routes/activity-library.routes'
import { openAccessRightsDatabase } from '../../../members/tests/db/access-rights-database'
import { activityLibraryFixture } from '../../../members/tests/support/activity-library-fixture'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { UpdateOfferService } from '../../src/application/update-offer/update-offer.service'
import { UpdateProductService } from '../../src/application/update-product/update-product.service'
import { FamilyLibrarySourceUnavailableError } from '../../src/domain/pricing/family-library-source.errors'
import {
  FamilyPriceRevisionSchema,
  FamilyPricingError,
} from '../../src/domain/pricing/family-price-revision'
import {
  buildFamilyLibraryPriceDrafts,
  familyPricingSource,
} from '../../src/domain/pricing/pricing-table'
import { ValidationError } from '../../src/domain/shared/errors'
import { MembersLibraryDirectoryHttpClient } from '../../src/infrastructure/gateways/members-library-directory.client'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import { DrizzleOfferRepository } from '../../src/infrastructure/persistence/drizzle/offer.repository'
import { DrizzleProductRepository } from '../../src/infrastructure/persistence/drizzle/product.repository'
import {
  familyCatalogPreparations,
  familyPriceRevisions,
  offers,
  products,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyPricingRoutes } from '../../src/interfaces/http/routes/family-pricing.routes'

const configured = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configured)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatória.')
describe.skipIf(!configured)('biblioteca aberta: quote/claim Catalog com fonte Members real', () => {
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
  async function sellingFixture() {
    const f = await fixture(), receipt = await f.service.prepareCatalog(f.command)
    const offer = receipt.offers.find((row) => row.code.endsWith('-mensal-v1'))
    if (!offer) throw new Error('Oferta mensal ausente.')
    const revision = await f.service.createDraft({
      revisionId: randomUUID(), offerId: offer.id, expectedPreviousRevision: 0,
      sourceCode: offer.code, actorUserId: f.author, guaranteeDays: 7,
      terms: {version:'fixture-library-quote-v1',sha256:'a'.repeat(64),documentUrl:'https://terms.example.invalid/quote'},
    })
    const register = (kind: 'pricing' | 'delivery_qualification') => f.service.registerApproval({
      approvalId:randomUUID(),kind,scope:'homologation',revisionIds:[revision.id],
      actorUserId:f.author,documentUrl:'https://approval.example.invalid/quote',documentSha256:'b'.repeat(64),
    })
    const pricing = await register('pricing'), delivery = await register('delivery_qualification')
    await f.service.publish({operationId:randomUUID(),revisionId:revision.id,expectedHeadId:null,
      actorUserId:f.author,pricingApprovalRecordRef:pricing.id,deliveryQualificationRecordRef:delivery.id})
    // Somente o banco GUID sintético: não habilita venda em ambiente algum.
    await f.db.update(products).set({status:'active'}).where(eq(products.id,revision.productId))
    await f.db.update(offers).set({status:'active'}).where(eq(offers.id,offer.id))
    const coverage = () => ({asOf:clock().toISOString(),activeFamilyPlan:null,admittedProfiles:2,
      gameCoveredProfiles:0,freeToolsCoveredProfiles:0,libraries:[{library:f.library.slug,coveredProfiles:0}]})
    const selection = () => ({quoteId:randomUUID(),checkoutContextId:randomUUID(),items:[{offerId:offer.id,quantity:1}],coverage:coverage()})
    const archive = () => f.repo.changeLibraryState(f.author,{requestId:randomUUID(),libraryId:f.library.id,
      expectedVersion:f.library.version,action:'archive'})
    return {...f,offer,revision,coverage,selection,archive}
  }
  test('biblioteca arquivada recusa nova cotação apesar do preço publicado e oferta ativa', async () => {
    const f = await sellingFixture()
    await f.archive()
    const result = await failure(f.repository.quote(f.selection(),clock()))
    expect(result).toBeInstanceOf(FamilyPricingError)
    expect(result).toMatchObject({code:'FAMILY_PRICE_UNAVAILABLE'})
  })
  test('arquivar depois da cotação recusa nova reserva sem apagar a cotação anterior', async () => {
    const f = await sellingFixture(), command=f.selection(), quote=await f.repository.quote(command,clock())
    await f.archive()
    const result=await failure(f.repository.claim({quoteId:command.quoteId,checkoutContextId:command.checkoutContextId,
      orderId:randomUUID(),coverage:f.coverage()},clock,true))
    expect(result).toBeInstanceOf(FamilyPricingError)
    expect(result).toMatchObject({code:'FAMILY_PRICE_UNAVAILABLE'})
    expect(await f.repository.quote(command,clock())).toEqual(quote)
  })
})
