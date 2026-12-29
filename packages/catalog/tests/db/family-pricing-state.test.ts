import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { familyPricingSource } from '../../src/domain/pricing/pricing-table'
import { MembersLibraryDirectoryHttpClient } from '../../src/infrastructure/gateways/members-library-directory.client'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import { offers, products } from '../../src/infrastructure/persistence/drizzle/schema'

const configured = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configured)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatória.')
describe.skipIf(!configured)('gestão de bibliotecas e preços sem truncamento SQL', () => {
  const databaseName = `family_pricing_state_${randomUUID().replaceAll('-', '')}`,
    now = new Date('2027-01-10T15:00:00Z')
  let admin: ReturnType<typeof postgres> | undefined,
    connection: DbConnection | undefined,
    created = false,
    repository: DrizzleFamilyPricingRepository
  function current() {
    if (!connection) throw new Error('Fixture não iniciada.')
    return connection
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['localhost', '127.0.0.1'].includes(url.hostname) ||
      !['/fase1_auth', '/sistemazero'].includes(url.pathname)
    )
      throw new Error('Banco local descartável identificado obrigatório.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString())
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'catalog_migrations',
    })
    repository = new DrizzleFamilyPricingRepository(connection.db, {
      newId: () => randomUUID(),
      quoteTtlSeconds: 900,
      checkoutTermsVersion: 'fixture-state-v1',
      libraryDirectory: new MembersLibraryDirectoryHttpClient({}),
    })
  }, 60_000)
  afterAll(async () => {
    const errors: unknown[] = []
    const attempt = async (work: () => Promise<unknown>) => {
      try {
        await work()
      } catch (error) {
        errors.push(error)
      }
    }
    await attempt(async () => {
      await connection?.close()
    })
    await attempt(async () => {
      if (created) await admin?.unsafe(`drop database "${databaseName}"`)
    })
    await attempt(async () => {
      await admin?.end({ timeout: 2 })
    })
    if (errors.length)
      throw new AggregateError(errors, 'Falha ao limpar bancoGUID da gestão comercial.')
  })
  beforeEach(async () => {
    // O bancoGUID pertence exclusivamente a este arquivo; nenhuma tabela compartilhada.
    await current()
      .sql`truncate catalog.family_catalog_preparations,catalog.products,catalog.offers,catalog.family_price_revisions,catalog.family_price_heads,catalog.family_price_publications,catalog.family_pricing_quotes,catalog.family_price_approvals cascade`
  })
  test('Escola de Pais atualiza a oferta principal do Vilão sem duplicar ou alterar a cortesia', async () => {
    const { sql: query } = current()
    const migration = await Bun.file(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0020_parent_school.sql',
      ),
    ).text()
    await query.unsafe(migration)
    const [item] =
      await query`select id, primary_offer_id from catalog.products where sku='transformando-o-vilao-em-aliado'`
    if (!item) throw new Error('Produto ausente')
    await query`update catalog.offers set slug='vilao-venda',status='active',price_cents=2700,access_mode='fixed',access_duration_value=6,access_duration_unit='months' where id=${item.primary_offer_id}`
    await query`insert into catalog.offers(id, product_id,code,slug,name,price_cents,access_mode,access_duration_value,access_duration_unit,created_at,updated_at)
       values(gen_random_uuid(),${item.id},'cortesia','vilao-cortesia','Cortesia',0,'fixed',7,'days',now(),now())`
    await query.unsafe(migration)
    const term = await Bun.file(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0021_course_term.sql',
      ),
    ).text()
    await query.unsafe(term)
    const [saved] =
      await query`select version from catalog.offers where id=${item.primary_offer_id}`
    await query.unsafe(term)
    const [again] =
      await query`select version from catalog.offers where id=${item.primary_offer_id}`
    expect(again?.version).toBe(saved?.version)
    const rows =
      await query`select o.id,o.slug,o.status,o.price_cents,o.access_mode,o.access_duration_value,o.access_duration_unit,p.primary_offer_id from catalog.offers o join catalog.products p on p.id=o.product_id where p.sku='transformando-o-vilao-em-aliado' order by o.slug`
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      slug: 'vilao-cortesia',
      price_cents: 0,
      access_mode: 'fixed',
      access_duration_value: 7,
      access_duration_unit: 'days',
    })
    expect(rows[1]).toMatchObject({
      id: item.primary_offer_id,
      primary_offer_id: item.primary_offer_id,
      slug: 'vilao-venda',
      status: 'active',
      price_cents: 4700,
      access_mode: 'fixed',
      access_duration_unit: 'months',
      access_duration_value: 6,
    })
  })

  test('estado administrativo sinaliza a próxima página em vez de ocultar a oferta101', async () => {
    const productId = randomUUID()
    await current()
      .db.insert(products)
      .values({
        id: productId,
        sku: `product-${productId}`,
        slug: `product-${productId}`,
        name: 'Acervo sintético com mais de cem condições',
        kind: 'service',
        audience: 'kids',
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      })
    const rows = Array.from({ length: 101 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      productId,
      code: `selected-${String(index).padStart(3, '0')}`,
      slug: `selected-${index}`,
      name: `Condição ${index}`,
      content: { commerceModel: 'family_v2' as const },
      priceCents: 1990,
      version: 1,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      status: 'draft' as const,
      accessMode: 'billing_cycle' as const,
      createdAt: now,
      updatedAt: now,
    }))
    await current().db.insert(offers).values(rows)
    const page = await repository.state(now)
    expect(page.offers.length).toBeLessThanOrEqual(100)
    expect(page).toHaveProperty('pagination.nextOfferId')
    expect(typeof page.pagination?.nextOfferId).toBe('string')
    const afterOfferId = page.pagination?.nextOfferId
    if (!afterOfferId) throw new Error('Continuação ausente.')
    await current().db.delete(offers).where(eq(offers.id, afterOfferId))
    const second = await repository.state(now, { limit: 100, afterOfferId })
    const lastOffer = rows[100]
    if (!lastOffer) throw new Error('Oferta101 ausente da fixture.')
    expect(second.offers.map((row) => row.offerId)).toEqual([lastOffer.id])
    expect(second.pagination?.nextOfferId).toBeNull()
    expect(new Set([...page.offers, ...second.offers].map((row) => row.offerId)).size).toBe(101)
    const selected = await repository.state(now, { limit: 100, productId })
    expect(selected.offers.every((row) => row.productId === productId)).toBe(true)
  })
  async function baseOffer() {
    const actorUserId = randomUUID(),
      receipt = await repository.prepareCatalog(
        {
          operationId: randomUUID(),
          actorUserId,
          expectedSourceSha256: familyPricingSource().sourceSha256,
        },
        now,
      )
    const offer = receipt.offers.find((row) => row.code === 'familia-completa-mensal-v2')
    if (!offer) throw new Error('Oferta base ausente.')
    const command = {
      revisionId: randomUUID(),
      offerId: offer.id,
      expectedPreviousRevision: 0,
      sourceCode: offer.code,
      actorUserId,
      guaranteeDays: 7,
      terms: {
        version: 'fixture-state-terms-v1',
        sha256: 'a'.repeat(64),
        documentUrl: 'https://terms.example.invalid/state',
      },
    }
    const revision = await repository.createDraft(command, now)
    const approval = (revisionId: string, kind: 'pricing' | 'delivery_qualification' = 'pricing') =>
      repository.registerApproval(
        {
          approvalId: randomUUID(),
          kind,
          scope: 'homologation',
          revisionIds: [revisionId],
          actorUserId,
          documentUrl: 'https://approval.example.invalid/state',
          documentSha256: 'b'.repeat(64),
        },
        now,
      )
    return { offer, command, revision, actorUserId, approval }
  }
  test('aceites percorrem100+1 e o filtro do produto não mistura outra oferta', async () => {
    const f = await baseOffer()
    for (let i = 0; i < 101; i++) await f.approval(f.revision.id)
    const first = await repository.state(now, { limit: 100, productId: f.revision.productId })
    expect(first.approvals).toHaveLength(100)
    const afterApprovalId = first.pagination?.nextApprovalId
    if (!afterApprovalId) throw new Error('Continuação de aceites ausente.')
    const second = await repository.state(now, {
      limit: 100,
      productId: f.revision.productId,
      afterApprovalId,
    })
    expect(second.approvals).toHaveLength(1)
    expect(new Set([...first.approvals, ...second.approvals].map((row) => row.id)).size).toBe(101)
    const other = await repository.state(now, { limit: 100, productId: randomUUID() })
    expect(other.offers).toHaveLength(0)
    expect(other.approvals).toHaveLength(0)
  })
  describe('histórico com25revisões publicadas', () => {
    let historyOfferId: string
    beforeEach(async () => {
      const started = performance.now()
      const f = await baseOffer()
      historyOfferId = f.offer.id
      let previous: string | null = null,
        revision = f.revision
      for (let index = 1; index <= 25; index++) {
        if (index > 1)
          revision = await repository.createDraft(
            { ...f.command, revisionId: randomUUID(), expectedPreviousRevision: index - 1 },
            now,
          )
        const pricing = await f.approval(revision.id),
          delivery = await f.approval(revision.id, 'delivery_qualification')
        await repository.publish(
          {
            operationId: randomUUID(),
            actorUserId: f.actorUserId,
            revisionId: revision.id,
            expectedHeadId: previous,
            pricingApprovalRecordRef: pricing.id,
            deliveryQualificationRecordRef: delivery.id,
          },
          now,
        )
        previous = revision.id
      }
      await repository.withdraw(
        {
          operationId: randomUUID(),
          actorUserId: f.actorUserId,
          revisionId: f.revision.id,
          reason: 'Registro sintético de retirada antiga.',
        },
        now,
      )
      // Precisão histórica legal do PostgreSQL; cursor não pode derivar do Date truncado a ms.
      await current().db.execute(
        sql`update catalog.family_price_publications set happened_at='2027-01-10T14:59:59.123456Z'::timestamptz where revision_id in(select id from catalog.family_price_revisions where offer_id=${f.offer.id}::uuid)`,
      )
      console.info('fixture.family_price_history', {
        revisions: 25,
        elapsedMs: performance.now() - started,
      })
      // As25publicações são preparação do cenário. O teste mantém os5s para a leitura real.
    }, 60_000)
    test('histórico navega além20 com empate de tempo sem perder head ou última revisão', async () => {
      const started = performance.now()
      const first = await repository.state(now, { limit: 20, historyOfferId }),
        entry = first.offers[0]
      if (!entry?.history?.nextRevisionBefore || !entry.history.nextPublicationBefore)
        throw new Error('Cursores históricos ausentes.')
      expect(entry.latestRevision).toBe(25)
      expect(entry.head?.revision).toBe(25)
      expect(entry.history).toMatchObject({ revisionsTotal: 25, publicationsTotal: 26 })
      expect(entry.revisions).toHaveLength(20)
      expect(entry.publications).toHaveLength(20)
      expect(entry.publications[0]?.kind).toBe('withdraw')
      const cursor = entry.history.nextPublicationBefore
      expect(cursor.happenedAt).toBe('2027-01-10T14:59:59.123456Z')
      const second = await repository.state(now, {
        limit: 20,
        historyOfferId,
        revisionBefore: entry.history.nextRevisionBefore,
        publicationBeforeAt: cursor.happenedAt,
        publicationBeforeKind: cursor.kind,
        publicationBeforeId: cursor.operationId,
      })
      const older = second.offers[0]
      expect(older?.latestRevision).toBe(25)
      expect(older?.head?.revision).toBe(25)
      expect(older?.revisions).toHaveLength(5)
      expect(older?.publications).toHaveLength(6)
      expect(
        new Set(
          [...entry.publications, ...(older?.publications ?? [])].map((row) => row.operationId),
        ).size,
      ).toBe(26)
      expect(older?.history?.nextRevisionBefore).toBeNull()
      expect(older?.history?.nextPublicationBefore).toBeNull()
      console.info('read.family_price_history', {
        pages: 2,
        elapsedMs: performance.now() - started,
      })
    })
  })
})
