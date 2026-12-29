import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  FamilyCatalogPreparationSchema,
  FamilyCatalogSourceViewSchema,
  FamilyPricingStateViewSchema,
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
describe.skipIf(!configured)('biblioteca aberta: preparação Catalog com fonte Members real', () => {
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
  test('prepara duas ofertas próprias para Matemática publicada, sem alterar preços ou ativar venda', async () => {
    const f = await fixture(),
      result = await f.service.prepareCatalog(f.command)
    expect(result.products).toHaveLength(1)
    expect(result.offers).toHaveLength(2)
    const rows = await f.db
      .select()
      .from(offers)
      .where(
        inArray(
          offers.id,
          result.offers.map((row) => row.id),
        ),
      )
    expect(rows.map((row) => row.priceCents).sort((a, b) => a - b)).toEqual([1990, 19900])
    expect(rows.every((row) => row.status === 'draft')).toBe(true)
    const productId = result.products[0]?.id
    if (!productId) throw new Error('Produto não preparado.')
    expect(
      (await f.db.select().from(products).where(eq(products.id, productId)))[0]?.metadata,
    ).toMatchObject({
      familyLibrary: f.identity,
    })
  })
  test('identidades diferentes com mesmo título não colidem; mudança de metadados não altera recibo aceito', async () => {
    const a = await fixture(),
      b = await fixture(),
      [left, right] = await Promise.all([
        a.service.prepareCatalog(a.command),
        b.service.prepareCatalog(b.command),
      ])
    expect(left.products[0]?.id).not.toBe(right.products[0]?.id)
    expect(new Set([...left.offers, ...right.offers].map((row) => row.code)).size).toBe(4)
    const edited = await a.repo.updateLibrary(a.author, {
      requestId: randomUUID(),
      libraryId: a.library.id,
      expectedVersion: a.library.version,
      title: 'Outro nome',
      description: a.library.description,
      curriculumFramework: a.library.curriculumFramework,
    })
    expect(await a.service.prepareCatalog(a.command)).toEqual(left)
    expect(
      await failure(a.service.prepareCatalog({ ...a.command, operationId: randomUUID() })),
    ).toBeInstanceOf(FamilyPricingError)
    const current = await a.service.librarySource(a.library.id)
    if (!current.library) throw new Error('Identidade comercial ausente.')
    expect(current.library?.metadataVersion).toBe(edited.version)
    const fresh = await a.service.prepareCatalog({
      ...a.command,
      operationId: randomUUID(),
      librarySelection: {
        libraryId: a.library.id,
        expectedFingerprint: current.library.fingerprint,
      },
    })
    expect(fresh.products[0]?.id).toBe(left.products[0]?.id)
    expect(fresh.offers.map((row) => row.id)).toEqual(left.offers.map((row) => row.id))
  })
  test('revisão congela identidade real e exige novo documento após mudança; acervo novo não invalida preço', async () => {
    const f = await fixture(),
      receipt = await f.service.prepareCatalog(f.command),
      offer = receipt.offers.find((row) => row.code.endsWith('-mensal-v2'))
    if (!offer) throw new Error('Oferta mensal ausente.')
    const command = {
        revisionId: randomUUID(),
        offerId: offer.id,
        expectedPreviousRevision: 0,
        sourceCode: offer.code,
        actorUserId: f.author,
        guaranteeDays: 7,
        terms: {
          version: 'fixture-terms-v1',
          sha256: 'a'.repeat(64),
          documentUrl: 'https://terms.example.invalid/library',
        },
      },
      first = await f.service.createDraft(command)
    expect(first.draft.library).toEqual(f.identity)
    expect(first.draft.schedule.bands[0]?.unitPriceCents).toBe(1990)
    const approve = async (revisionId: string) => {
      const rows = await Promise.all(
        (['pricing', 'delivery_qualification'] as const).map((kind) =>
          f.service.registerApproval({
            approvalId: randomUUID(),
            kind,
            scope: 'homologation',
            revisionIds: [revisionId],
            actorUserId: f.author,
            documentUrl: 'https://approval.example.invalid/library',
            documentSha256: 'b'.repeat(64),
          }),
        ),
      )
      const pricing = rows.find((row) => row.kind === 'pricing'),
        delivery = rows.find((row) => row.kind === 'delivery_qualification')
      if (!pricing || !delivery) throw new Error('Aceites ausentes.')
      return { pricingApprovalRecordRef: pricing.id, deliveryQualificationRecordRef: delivery.id }
    }
    await f.authoring.publishApproved(f.library)
    const publish = {
      operationId: randomUUID(),
      actorUserId: f.author,
      revisionId: first.id,
      expectedHeadId: null,
      ...(await approve(first.id)),
    }
    expect(await f.service.publish(publish)).toEqual(first)
    expect((await f.db.select().from(offers).where(eq(offers.id, offer.id)))[0]?.status).toBe(
      'draft',
    )
    const second = await f.service.createDraft({
      ...command,
      revisionId: randomUUID(),
      expectedPreviousRevision: 1,
    })
    const edited = await f.repo.updateLibrary(f.author, {
      requestId: randomUUID(),
      libraryId: f.library.id,
      expectedVersion: f.library.version,
      title: 'Matemática — título atualizado',
      description: f.library.description,
      curriculumFramework: f.library.curriculumFramework,
    })
    expect(
      await failure(
        f.service.publish({
          ...publish,
          operationId: randomUUID(),
          revisionId: second.id,
          expectedHeadId: first.id,
          ...(await approve(second.id)),
        }),
      ),
    ).toBeInstanceOf(FamilyPricingError)
    const third = await f.service.createDraft({
      ...command,
      revisionId: randomUUID(),
      expectedPreviousRevision: 2,
    })
    expect(third.draft.library?.metadataVersion).toBe(edited.version)
    expect(third.draft.library?.title).toBe(edited.title)
    expect(
      (
        await f.db.select().from(familyPriceRevisions).where(eq(familyPriceRevisions.id, first.id))
      )[0]?.document,
    ).toEqual(first)
  })
  test('a espera por trava consome o prazo original e reverte toda a preparação', async () => {
    const f = await fixture()
    let release = () => {},
      locked = () => {}
    const held = new Promise<void>((resolve) => {
        release = resolve
      }),
      acquired = new Promise<void>((resolve) => {
        locked = resolve
      }),
      blocker = f.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('family-catalog-preparation',0))`,
        )
        locked()
        await held
      })
    await acquired
    const pending = failure(f.service.prepareCatalog(f.command))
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
        await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(waiting).toBe(true)
      now = base.getTime() + 2000
    } finally {
      release()
      await blocker
    }
    expect(await pending).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
    expect(
      await f.db
        .select()
        .from(familyCatalogPreparations)
        .where(eq(familyCatalogPreparations.operationId, f.command.operationId)),
    ).toHaveLength(0)
    expect(
      await f.db
        .select()
        .from(products)
        .where(eq(products.sku, `family-v2-biblioteca-${f.library.id}`)),
    ).toHaveLength(0)
  })
  test('edição genérica não redireciona o vínculo nem a origem comercial do produto e oferta', async () => {
    const f = await fixture(),
      receipt = await f.service.prepareCatalog(f.command),
      productRef = receipt.products[0],
      offerRef = receipt.offers[0]
    if (!productRef || !offerRef) throw new Error('Preparação incompleta.')
    const [product] = await f.db.select().from(products).where(eq(products.id, productRef.id)),
      [offer] = await f.db.select().from(offers).where(eq(offers.id, offerRef.id))
    if (!product?.metadata || !offer?.metadata) throw new Error('Origem comercial ausente.')
    const productRepo = new DrizzleProductRepository(f.db),
      offerRepo = new DrizzleOfferRepository(f.db),
      logger = createLogger({ level: 'error' })
    expect(
      await failure(
        new UpdateProductService(productRepo, logger, offerRepo).execute({
          id: product.id,
          metadata: {
            ...product.metadata,
            familyLibrary: { ...f.identity, libraryId: randomUUID() },
          },
        }),
      ),
    ).toBeInstanceOf(ValidationError)
    expect(
      await failure(
        new UpdateOfferService(
          offerRepo,
          productRepo,
          new ResolveOfferEntitlementsService(productRepo),
          logger,
        ).execute({
          id: offer.id,
          metadata: { ...offer.metadata, familyCatalogKey: 'outra-biblioteca' },
        }),
      ),
    ).toBeInstanceOf(ValidationError)
    expect(
      (await f.db.select().from(products).where(eq(products.id, product.id)))[0]?.metadata,
    ).toEqual(product.metadata)
    expect((await f.db.select().from(offers).where(eq(offers.id, offer.id)))[0]?.metadata).toEqual(
      offer.metadata,
    )
  })
  test('revisão histórica usa somente seu slug congelado; código/nome sem prova não classifica biblioteca', async () => {
    const f = await fixture(),
      productId = randomUUID(),
      offerId = randomUUID(),
      code = `congelado-${randomUUID()}`,
      current = buildFamilyLibraryPriceDrafts(f.identity, {
        scheduleIdForCode: () => randomUUID(),
        version: 1,
        validFrom: base.toISOString(),
      }).find((draft) => draft.pricingMode === 'one_time')
    if (!current) throw new Error('Condição anual ausente.')
    const { library: _library, ...historicalDraft } = current
    // Documento sintético no shape anterior, sem alegar coorte real ou executar backfill.
    const historical = FamilyPriceRevisionSchema.parse({
      id: randomUUID(),
      offerId,
      productId,
      description: 'Nome sem classificação',
      revision: 1,
      draft: { ...historicalDraft, code },
      terms: {
        version: 'legacy-fixture-v1',
        sha256: 'f'.repeat(64),
        documentUrl: 'https://terms.example.invalid/legacy',
      },
      guaranteeDays: 7,
      createdAt: base.toISOString(),
      createdBy: f.author,
    })
    await f.db.insert(products).values({
      id: productId,
      audience: 'kids',
      sku: `historico-${productId}`,
      slug: `historico-${productId}`,
      name: 'Nome sem classificação',
      kind: 'service',
      status: 'draft',
      metadata: { commerceModel: 'family_v2', familyCatalogKey: 'historical-unbound' },
      createdAt: base,
      updatedAt: base,
    })
    await f.db.insert(offers).values({
      id: offerId,
      productId,
      code,
      slug: `oferta-${offerId}`,
      name: 'Outro nome',
      status: 'draft',
      priceCents: 19900,
      pricingMode: 'one_time',
      accessMode: 'fixed',
      accessDurationValue: 12,
      accessDurationUnit: 'months',
      content: { commerceModel: 'family_v2' },
      createdAt: base,
      updatedAt: base,
    })
    await f.db.insert(familyPriceRevisions).values({
      id: historical.id,
      offerId,
      productId,
      revision: 1,
      requestHash: '0'.repeat(64),
      document: historical,
      state: 'draft',
      createdAt: base,
    })
    const revision = await f.service.createDraft({
      revisionId: randomUUID(),
      offerId,
      expectedPreviousRevision: 1,
      sourceCode: code,
      actorUserId: f.author,
      terms: historical.terms,
      guaranteeDays: 7,
    })
    expect(revision.draft.library).toEqual(f.identity)
    expect(revision.draft.code).toBe(code)
    expect(revision.draft.schedule.bands[0]?.unitPriceCents).toBe(19900)
    expect(
      (
        await f.db
          .select()
          .from(familyPriceRevisions)
          .where(eq(familyPriceRevisions.id, historical.id))
      )[0]?.document,
    ).toEqual(historical)
    const unsupportedId = randomUUID()
    await f.db.insert(offers).values({
      id: unsupportedId,
      productId,
      code: `biblioteca-${f.library.slug}-mensal-v1`,
      slug: `oferta-${unsupportedId}`,
      name: f.library.title,
      status: 'draft',
      priceCents: 1990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      content: { commerceModel: 'family_v2' },
      createdAt: base,
      updatedAt: base,
    })
    expect(
      await failure(
        f.service.createDraft({
          revisionId: randomUUID(),
          offerId: unsupportedId,
          expectedPreviousRevision: 0,
          sourceCode: `biblioteca-${f.library.slug}-mensal-v1`,
          actorUserId: f.author,
          terms: historical.terms,
          guaranteeDays: 7,
        }),
      ),
    ).toBeInstanceOf(FamilyPricingError)
  })
  test('gestão HTTP seleciona fatos reais sem receber preço/autor/metadata ou publicar a prova privada', async () => {
    const f = await fixture(),
      internalToken = 'fixture-catalog-commercial-token',
      logger = createLogger({ level: 'error' }),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const mapped = buildErrorResponse({ code, error, logger })
          set.status = mapped.status
          return mapped.body
        })
        .use(familyPricingRoutes({ service: f.service, internalToken, invalidateOffer: () => {} })),
      headers = {
        'content-type': 'application/json',
        'x-internal-token': internalToken,
        'x-auth-user-id': f.author,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
      },
      call = (path: string, body: unknown, role = 'admin') =>
        app.handle(
          new Request(`http://catalog.test/catalog/admin/family-prices/${path}`, {
            method: 'POST',
            headers: { ...headers, 'x-auth-user-role': role },
            body: JSON.stringify(body),
          }),
        )
    expect((await call('source/library', { libraryId: f.library.id }, 'customer')).status).toBe(403)
    const response = await call('source/library', { libraryId: f.library.id })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const raw: unknown = await response.json(),
      source = FamilyCatalogSourceViewSchema.parse(raw)
    expect(source.library).toEqual(f.identity)
    expect(source.offers).toHaveLength(2)
    expect(raw).not.toHaveProperty('answer')
    expect(raw).not.toHaveProperty('checkedAt')
    expect(raw).not.toHaveProperty('validUntil')
    expect(raw).not.toHaveProperty('deadline')
    const { actorUserId: _actor, ...body } = f.command
    // A borda normaliza campos extras como no contrato HTTP existente; eles nunca definem ator ou preço.
    const prepared = await call('prepare', { ...body, actorUserId: randomUUID(), priceCents: 1 })
    expect(prepared.status).toBe(200)
    const receipt = FamilyCatalogPreparationSchema.parse(await prepared.json())
    expect(
      (
        await f.db
          .select()
          .from(familyCatalogPreparations)
          .where(eq(familyCatalogPreparations.operationId, receipt.operationId))
      )[0]?.actorUserId,
    ).toBe(f.author)
    expect(
      (
        await f.db
          .select()
          .from(offers)
          .where(
            inArray(
              offers.id,
              receipt.offers.map((row) => row.id),
            ),
          )
      )
        .map((row) => row.priceCents)
        .sort((a, b) => a - b),
    ).toEqual([1990, 19900])
    const replay = await call('prepare', body)
    expect(replay.status).toBe(200)
    expect(await replay.json()).toEqual(receipt)
  })
  test('pesquisa administrativa usa o TCP Members e estado recém-preparado preserva CASzero real', async () => {
    const f = await fixture(),
      page = await f.service.searchLibraries({ query: f.library.title, limit: 100 })
    expect(page.libraries.some((library) => library.libraryId === f.library.id)).toBe(true)
    expect(page.libraries.every((library) => library.title.includes('Matemática'))).toBe(true)
    const receipt = await f.service.prepareCatalog(f.command),
      productId = receipt.products[0]?.id
    if (!productId) throw new Error('Produto não preparado.')
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({
          code,
          error,
          logger: createLogger({ level: 'error' }),
        })
        set.status = response.status
        return response.body
      })
      .use(
        familyPricingRoutes({
          service: f.service,
          internalToken: token,
          invalidateOffer: () => {},
        }),
      )
    const headers = {
      'x-internal-token': token,
      'x-auth-user-id': f.author,
      'x-auth-user-status': 'active',
      'x-auth-user-role': 'admin',
    }
    const response = await app.handle(
      new Request(
        `http://localhost/catalog/admin/family-prices/state?productId=${productId}&limit=20`,
        { headers },
      ),
    )
    expect(response.status).toBe(200)
    const state = FamilyPricingStateViewSchema.parse(await response.json())
    expect(state.offers).toHaveLength(2)
    expect(
      state.offers.every((offer) => offer.productId === productId && offer.offerVersion === 0),
    ).toBe(true)
    const refused = await app.handle(
      new Request('http://localhost/catalog/admin/family-prices/libraries/search', {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json', 'x-auth-user-role': 'customer' },
        body: JSON.stringify({ query: f.library.title, limit: 20 }),
      }),
    )
    expect(refused.status).toBe(403)
  })
  test('replay aceito não depende da fonte atual depois de uma queda real do Members', async () => {
    const f = await fixture(),
      receipt = await f.service.prepareCatalog(f.command)
    const offer = receipt.offers[0]
    if (!offer) throw new Error('Oferta ausente.')
    const draftCommand = {
        revisionId: randomUUID(),
        offerId: offer.id,
        expectedPreviousRevision: 0,
        sourceCode: offer.code,
        actorUserId: f.author,
        guaranteeDays: 7,
        terms: {
          version: 'fixture-terms-outage-v1',
          sha256: 'c'.repeat(64),
          documentUrl: 'https://terms.example.invalid/outage',
        },
      },
      revision = await f.service.createDraft(draftCommand),
      pricing = await f.service.registerApproval({
        approvalId: randomUUID(),
        actorUserId: f.author,
        kind: 'pricing',
        scope: 'homologation',
        revisionIds: [revision.id],
        documentUrl: 'https://approval.example.invalid/outage',
        documentSha256: 'd'.repeat(64),
      }),
      delivery = await f.service.registerApproval({
        approvalId: randomUUID(),
        actorUserId: f.author,
        kind: 'delivery_qualification',
        scope: 'homologation',
        revisionIds: [revision.id],
        documentUrl: 'https://approval.example.invalid/outage',
        documentSha256: 'e'.repeat(64),
      }),
      publishCommand = {
        operationId: randomUUID(),
        actorUserId: f.author,
        revisionId: revision.id,
        expectedHeadId: null,
        pricingApprovalRecordRef: pricing.id,
        deliveryQualificationRecordRef: delivery.id,
      }
    await f.service.publish(publishCommand)
    const stop = stopServer
    stopServer = undefined
    await stop?.()
    expect(await f.service.prepareCatalog(f.command)).toEqual(receipt)
    expect(await f.service.createDraft(draftCommand)).toEqual(revision)
    expect(await f.service.publish(publishCommand)).toEqual(revision)
    expect(
      await failure(f.service.prepareCatalog({ ...f.command, operationId: randomUUID() })),
    ).toBeInstanceOf(FamilyLibrarySourceUnavailableError)
  })
})
