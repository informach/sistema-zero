import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  FamilyCatalogPreparationSchema,
  FamilyPriceApprovalSchema,
  FamilyPricingQuoteSchema,
} from '@sistemazero/core/family-commerce'
import { createLogger } from '@sistemazero/core/logging'
import { eq, inArray } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { FamilyPriceRevisionSchema } from '../../src/domain/pricing/family-price-revision'
import { familyPricingSource } from '../../src/domain/pricing/pricing-table'
import { MembersLibraryDirectoryHttpClient } from '../../src/infrastructure/gateways/members-library-directory.client'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from '../../src/infrastructure/persistence/drizzle/family-pricing.repository'
import {
  familyPricingQuotes,
  offers,
  products,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyPricingRoutes } from '../../src/interfaces/http/routes/family-pricing.routes'

/**
 * Contrato de aceite da P1-04 (plano da fase 1), com o preço da proposta Família de 03/12/2026:
 * 12 meses por R$ 3.190 em compra única, duas crianças e todo o catálogo digital.
 */
export type ProbeP104 = {
  quoteDirectAnnual(): Promise<{
    totalCents: number
    autoRenew: boolean
    profileCapacity: number
    gameIncluded: boolean
    digitalCatalogIncluded: boolean
  }>
}

export async function assertP104(sut: ProbeP104) {
  const r = await sut.quoteDirectAnnual()
  expect(r).toEqual({
    totalCents: 319000,
    autoRenew: false,
    profileCapacity: 2,
    gameIncluded: true,
    digitalCatalogIncluded: true,
  })
}

const configuredUrl = process.env.FAMILY_PRICING_TEST_DATABASE_URL
if (process.env.FAMILY_PRICING_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_PRICING_TEST_DATABASE_URL obrigatória.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(parsed.pathname)
  )
    throw new Error('Prova comercial exige PostgreSQL local descartável identificado.')
}
const databaseName = `family_pricing_probe_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-12-01T12:00:00.000Z')
const token = 'family-prices-probe-token'
const operator = {
  'x-internal-token': token,
  'x-auth-user-id': randomUUID(),
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
}
const terms = {
  version: 'termos-familia-probe-v1',
  sha256: 'c'.repeat(64),
  documentUrl: 'https://termos.example.invalid/familias/probe-v1',
}

let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let created = false

describe.skipIf(!configuredUrl)('P1-04 · probe da cotação familiar no PostgreSQL real', () => {
  let app: { handle(request: Request): Promise<Response> }
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const url = new URL(configuredUrl)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {}, connect_timeout: 3 })
    if (!/^family_pricing_probe_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 3 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'catalog_migrations',
      migrationsSchema: 'drizzle',
    })
    const repository = new DrizzleFamilyPricingRepository(connection.db, {
      newId: () => crypto.randomUUID(),
      quoteTtlSeconds: 900,
      checkoutTermsVersion: 'checkout-probe-v1',
      libraryDirectory: new MembersLibraryDirectoryHttpClient({}),
    })
    const logger = createLogger({ level: 'error' })
    app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        familyPricingRoutes({
          service: new FamilyPricingService(repository, () => now, true),
          internalToken: token,
          invalidateOffer() {},
        }),
      )
  }, 60_000)
  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (created) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })

  async function post(route: string, body: unknown, headers: Record<string, string>) {
    const response = await app.handle(
      new Request(`http://probe${route}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
    const json: unknown = await response.json()
    if (response.status !== 200)
      throw new Error(`${route} respondeu ${response.status}: ${JSON.stringify(json)}`)
    return json
  }

  const probe: ProbeP104 = {
    async quoteDirectAnnual() {
      const db = connection?.db
      if (!db) throw new Error('Banco não preparado.')
      // 1. Preparação administrativa real: dois produtos e quatro ofertas gerais em rascunho.
      const receipt = FamilyCatalogPreparationSchema.parse(
        await post(
          '/catalog/admin/family-prices/prepare',
          { operationId: randomUUID(), expectedSourceSha256: familyPricingSource().sourceSha256 },
          operator,
        ),
      )
      const offer = receipt.offers.find((item) => item.code === 'familia-completa-12-meses-v2')
      if (!offer) throw new Error('Oferta anual não preparada.')
      // 2. Revisão a partir da fonte versionada e publicação controlada pelo head.
      const revision = FamilyPriceRevisionSchema.parse(
        await post(
          '/catalog/admin/family-prices/revisions',
          {
            revisionId: randomUUID(),
            offerId: offer.id,
            expectedPreviousRevision: 0,
            sourceCode: 'familia-completa-12-meses-v2',
            terms,
            guaranteeDays: 7,
          },
          operator,
        ),
      )
      // Aceites de homologação registrados pela gestão: preço e qualificação da entrega.
      const approval = async (kind: string) =>
        FamilyPriceApprovalSchema.parse(
          await post(
            '/catalog/admin/family-prices/approvals',
            {
              approvalId: randomUUID(),
              kind,
              scope: 'homologation',
              revisionIds: [revision.id],
              documentUrl: 'https://aceites.example.invalid/familias/probe',
              documentSha256: 'e'.repeat(64),
            },
            operator,
          ),
        )
      const pricing = await approval('pricing')
      const delivery = await approval('delivery_qualification')
      await post(
        `/catalog/admin/family-prices/revisions/${revision.id}/publish`,
        {
          operationId: randomUUID(),
          expectedHeadId: null,
          pricingApprovalRecordRef: pricing.id,
          deliveryQualificationRecordRef: delivery.id,
        },
        operator,
      )
      // 3. Ativação é da P1-21; o probe a simula só no banco descartável.
      await db.update(offers).set({ status: 'active' }).where(eq(offers.id, offer.id))
      await db.update(products).set({ status: 'active' }).where(eq(products.id, offer.productId))
      // 4. Cotação pela rota interna do checkout, para uma família nova.
      const quoteId = randomUUID()
      await post(
        '/catalog/internal/family-prices/quotes',
        {
          quoteId,
          checkoutContextId: randomUUID(),
          items: [{ offerId: offer.id, quantity: 1 }],
          coverage: {
            asOf: now.toISOString(),
            activeFamilyPlan: null,
            admittedProfiles: 0,
            gameCoveredProfiles: 0,
            freeToolsCoveredProfiles: 0,
            libraries: [
              { library: 'school', coveredProfiles: 0 },
              { library: 'autonomy_coexistence', coveredProfiles: 0 },
            ],
          },
        },
        { 'x-internal-token': token },
      )
      // 5. O resultado vem do documento persistido, não da resposta HTTP.
      const [row] = await db
        .select({ document: familyPricingQuotes.document })
        .from(familyPricingQuotes)
        .where(inArray(familyPricingQuotes.id, [quoteId]))
      const persisted = FamilyPricingQuoteSchema.parse(row?.document)
      const [component] = persisted.components
      if (!component || persisted.components.length !== 1)
        throw new Error('Cotação sem o componente anual.')
      return {
        totalCents: persisted.snapshot.saleTotalCents,
        autoRenew: component.autoRenew,
        profileCapacity: component.benefits.familyProfileCapacity,
        gameIncluded: component.benefits.game,
        digitalCatalogIncluded: component.benefits.digitalCatalog,
      }
    },
  }

  test('anual direto: R$ 3.190 em compra única, duas crianças e o catálogo digital inteiro', async () => {
    await assertP104(probe)
  })
})
