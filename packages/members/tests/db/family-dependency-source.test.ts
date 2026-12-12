/** PostgreSQL real e migrations oficiais; fatos Auth sintéticos, sem afirmar integração pública. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { GrantSource, ResourceRef } from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { FamilyDependencyAdmission } from '../../src/application/profile-admission/family-dependency-admission'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyDependencySourceReader } from '../../src/infrastructure/persistence/drizzle/family-dependency-source.reader'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2026-12-10T12:00:00Z'),
  clock = () => new Date(base)
describe.skipIf(!accessRightsDatabaseUrl)('classificação da dependência da compra familiar', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })

  async function seed(
    options: {
      kind?: GrantSource['kind']
      profile?: boolean
      policy?: string
      resource?: ResourceRef
      endsAt?: string
      revoked?: boolean
    } = {},
  ) {
    const rights = new DrizzleAccessRightsRepository(database.connection.db)
    const source = { kind: options.kind ?? 'purchase', id: randomUUID(), version: 1 }
    const familyId = randomUUID()
    const beneficiary = options.profile
      ? { kind: 'profile' as const, profileId: randomUUID() }
      : { kind: 'family' as const, familyId }
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: options.profile ? null : 2,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: options.resource ?? { kind: 'digital_catalog', audience: 'family' },
            actions: ['read'],
            startsAt: new Date(base - 1000).toISOString(),
            endsAt: options.endsAt ?? null,
            policyVersion: options.policy ?? PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      clock(),
    )
    if (options.revoked)
      await rights.applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 1,
          source: { ...source, version: 2 },
          beneficiary,
          profileCapacity: options.profile ? null : 2,
          state: 'revoked',
          grants: [],
          endCause: 'security_revoked',
        },
        clock(),
      )
    return { source, familyId }
  }

  test('só a compra familiar do catálogo digital atual consulta fatos; legados e fontes independentes ficam fora', async () => {
    const current = await seed()
    const independent = await Promise.all([
      seed({ kind: 'manual' }),
      seed({ kind: 'scholarship' }),
      seed({ kind: 'institution_contract' }),
      seed({ profile: true }),
      seed({ policy: 'family-v1' }),
      seed({ resource: { kind: 'journey', audience: 'kids' } }),
      seed({ revoked: true }),
    ])
    const reader = new DrizzleFamilyDependencySourceReader(database.connection.db)
    const expired = await seed({ endsAt: new Date(base).toISOString() })
    // Product nature survives the commercial end; admission still checks the real grant period.
    expect(
      await reader.requiresDependency(
        expired.source,
        createAuthorityWindow({ clock, unavailable: () => new FamilyDependencyUnavailableError() }),
      ),
    ).toBe(true)
    let factualReads = 0
    const admission = new FamilyDependencyAdmission({
      sources: reader,
      clock,
      facts: {
        read: async (request) => {
          factualReads++
          return {
            source: 'auth-family-dependency-facts-v1',
            request,
            checkedAt: request.window.checkedAt,
            validUntil: request.window.validUntil,
            records: request.profileIds.map((profileId) => ({
              state: 'known',
              profileId,
              familyId: current.familyId,
              profileAgeVersion: 3,
              dependentUntil: '2027-12-10T03:00:00.000Z',
            })),
          }
        },
      },
    })
    const profileId = randomUUID()
    for (const fixture of independent) {
      await admission.prepare(fixture.source, [profileId])
      expect(factualReads).toBe(0)
    }
    const prepared = await admission.prepare(current.source, [profileId])
    expect(factualReads).toBe(1)
    expect(prepared.allocation(current.source, profileId, current.familyId, 0)).toEqual({
      familyDependentUntil: new Date('2027-12-10T03:00:00.000Z'),
      familyDependencyAgeVersion: 3,
    })
  }, 15000)

  test('a inexistência da fonte não renova nem dispensa a janela herdada', async () => {
    let elapsed = 0
    const window = createAuthorityWindow({
      clock,
      monotonic: () => elapsed,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
    elapsed = 2000
    const reader = new DrizzleFamilyDependencySourceReader(database.connection.db)
    await expect(
      reader.requiresDependency({ kind: 'purchase', id: randomUUID() }, window),
    ).rejects.toBeInstanceOf(FamilyDependencyUnavailableError)
  })
})
