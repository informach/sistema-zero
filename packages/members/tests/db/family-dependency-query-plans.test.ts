/** Cloud-only query profiling on an isolated migrated database, with synthetic volume. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import type { GrantSource } from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import { CurrentFamilyDependencyService } from '../../src/application/access-rights/current-family-dependency.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSelection } from '../../src/domain/access-rights/access-facts'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleFamilyDependencySourceReader } from '../../src/infrastructure/persistence/drizzle/family-dependency-source.reader'
import { schema } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const CapturedQuery = z.object({
  query: z.string().startsWith('select '),
  params: z.array(z.union([z.string(), z.number(), z.boolean(), z.null()])),
})
const PlanNode = z.object({
  'Node Type': z.string(),
  Alias: z.string().optional(),
  'Relation Name': z.string().optional(),
  'Index Name': z.string().optional(),
  'Plan Rows': z.number().optional(),
  'Actual Rows': z.number().optional(),
  'Actual Loops': z.number().optional(),
  'Shared Hit Blocks': z.number().optional(),
  'Shared Read Blocks': z.number().optional(),
  'Rows Removed by Filter': z.number().optional(),
  'Rows Removed by Join Filter': z.number().optional(),
  Plans: z.array(z.unknown()).default([]),
})
const Explain = z
  .array(
    z.object({
      'QUERY PLAN': z
        .array(
          z.object({
            Plan: z.unknown(),
            'Planning Time': z.number().optional(),
            'Execution Time': z.number().optional(),
          }),
        )
        .length(1),
    }),
  )
  .length(1)

function nodes(input: unknown): Omit<z.infer<typeof PlanNode>, 'Plans'>[] {
  const { Plans: children, ...node } = PlanNode.parse(input)
  return [node, ...children.flatMap(nodes)]
}
function summarize(input: unknown) {
  const plan = Explain.parse(input)[0]?.['QUERY PLAN'][0]
  if (!plan) throw new Error('Missing measured PostgreSQL plan')
  return {
    planningMs: plan['Planning Time'],
    executionMs: plan['Execution Time'],
    nodes: nodes(plan.Plan),
  }
}

async function sequentialSamples<T>(run: () => Promise<T>, verify: (value: T) => void) {
  verify(await run())
  const elapsed: number[] = []
  for (let sample = 0; sample < 10; sample++) {
    const started = performance.now()
    verify(await run())
    elapsed.push(performance.now() - started)
  }
  return elapsed.sort((a, b) => a - b)
}

describe.skipIf(!accessRightsDatabaseUrl)('planos reais da fila financeira com volume', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })

  test('prioridade encontra o último perfil, com lote limitado e acesso indexado', async () => {
    const volume = 20_000
    const history = 100
    const source: GrantSource = { kind: 'purchase', id: randomUUID(), version: 1 }
    const familyId = randomUUID()
    const target = 'ffffffff-ffff-4fff-bfff-ffffffffffff'
    const at = new Date()
    const rights = new DrizzleAccessRightsRepository(database.connection.db)
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        state: 'confirmed',
        beneficiary: { kind: 'family', familyId },
        profileCapacity: volume + 1,
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary: { kind: 'family', familyId },
            resource: { kind: 'digital_catalog', audience: 'family' },
            actions: ['read', 'start'],
            startsAt: new Date(at.getTime() - 2 * 86400000).toISOString(),
            endsAt: null,
            policyVersion: PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      at,
    )
    const sql = database.connection.sql
    const [engine] = await sql<
      { version: string }[]
    >`select current_setting('server_version') as version`
    if (!engine?.version) throw new Error('Missing measured PostgreSQL version')
    // Synthetic allocation population only. This does not impersonate an Auth age fact.
    await sql`insert into members.profile_allocations
      (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,starts_at)
      select gen_random_uuid(),'purchase',${source.id}::uuid,'family',${familyId}::uuid,
        gen_random_uuid(),1,'active',${at.toISOString()}::timestamptz
      from generate_series(1,${volume})`
    await sql`insert into members.profile_allocations
      (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,starts_at)
      values (${target}::uuid,'purchase',${source.id}::uuid,'family',${familyId}::uuid,
        ${target}::uuid,1,'active',${at.toISOString()}::timestamptz)`
    await sql`insert into members.profile_allocations
      (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,
       starts_at,ends_at,family_dependent_until,family_dependency_age_version)
      select gen_random_uuid(),'purchase',${source.id}::uuid,'family',${familyId}::uuid,
        ${target}::uuid,2,'ended',${new Date(at.getTime() - 86400000).toISOString()}::timestamptz,
        ${at.toISOString()}::timestamptz,${new Date(at.getTime() + 86400000).toISOString()}::timestamptz,8
      from generate_series(1,${history})`
    await sql`analyze members.profile_allocations`
    await sql`analyze members.access_grant_sources`
    await sql`analyze members.access_grants`
    const queries: z.infer<typeof CapturedQuery>[] = []
    const coverageQueries: z.infer<typeof CapturedQuery>[] = []
    let capturing: 'candidates' | 'coverage' | null = 'candidates'
    const db = drizzle(sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query, params) {
          if (capturing && query.startsWith('select ') && query.includes('"profile_allocations"')) {
            const captured = CapturedQuery.parse({ query, params })
            if (capturing === 'candidates') queries.push(captured)
            else coverageQueries.push(captured)
          }
        },
      },
    })
    const reader = new DrizzleFamilyDependencySourceReader(db)
    const run = () =>
      reader.allocationCandidates(
        source,
        createAuthorityWindow({
          clock: () => new Date(),
          unavailable: () => new FamilyDependencyUnavailableError(),
        }),
        20,
        [target],
      )
    const first = await run()
    capturing = null
    expect(first).toHaveLength(20)
    expect(first[0]?.profileId).toBe(target)
    expect(queries.length).toBeGreaterThan(0)
    expect(queries.length).toBeLessThanOrEqual(2)
    const elapsed = await sequentialSamples(run, (rows) => expect(rows).toEqual(first))
    const inspect = async (captured: readonly z.infer<typeof CapturedQuery>[]) => {
      const plans = []
      for (const query of captured)
        plans.push({
          custom: summarize(
            await sql.unsafe(`explain (analyze,buffers,format json) ${query.query}`, query.params),
          ),
          generic: summarize(
            await sql.unsafe(`explain (generic_plan,format json) ${query.query}`).simple(),
          ),
        })
      return plans
    }
    const measured = await inspect(queries)
    const clock = () => new Date()
    const current = new DrizzleAccessRightsRepository(db, {
      clock,
      reader: new CurrentFamilyDependencyService({
        clock,
        facts: {
          async read(request) {
            // Synthetic Auth facts only: this phase measures real SQL, not Auth network latency.
            return {
              source: 'auth-family-dependency-facts-v1',
              request,
              checkedAt: request.window.checkedAt,
              validUntil: request.window.validUntil,
              records: request.profileIds.map((profileId) => ({
                state: 'known',
                profileId,
                familyId,
                profileAgeVersion: 9,
                dependentUntil: new Date(Date.now() + 86400000).toISOString(),
              })),
            }
          },
        },
      }),
    })
    const selection: AccessSelection = {
      profileId: target,
      resource: { kind: 'course', courseId: randomUUID() },
      action: 'start',
    }
    const readCoverage = () => current.evidence(selection)
    capturing = 'coverage'
    const covered = await readCoverage()
    capturing = null
    const initialCoverage = licenseCoverage(selection, covered, clock())
    if (initialCoverage.state !== 'covered')
      throw new Error('Expected actual financial SQL coverage')
    expect(coverageQueries).toHaveLength(2)
    const coverageElapsed = await sequentialSamples(readCoverage, (rows) => {
      const coverage = licenseCoverage(selection, rows, clock())
      expect(coverage.state).toBe('covered')
      if (coverage.state === 'covered')
        expect(coverage.sourceGrantIds).toEqual(initialCoverage.sourceGrantIds)
    })
    const coveragePlans = await inspect(coverageQueries)
    await mkdir('.cache', { recursive: true })
    await Bun.write(
      '.cache/familia-financial-plans.json',
      JSON.stringify(
        {
          sha: process.env.GITHUB_SHA ?? null,
          postgresVersion: engine.version,
          population: volume + 1 + history,
          activePopulation: volume + 1,
          targetHistory: history,
          returned: first.length,
          queryCount: queries.length,
          samples: elapsed.length,
          sequentialP50Ms: elapsed[4],
          sequentialP95Ms: elapsed[9],
          plans: measured,
          coverage: {
            queryCount: coverageQueries.length,
            samples: coverageElapsed.length,
            sequentialP50Ms: coverageElapsed[4],
            sequentialP95Ms: coverageElapsed[9],
            authTransport: 'synthetic facts, no Auth network latency',
            plans: coveragePlans,
          },
        },
        null,
        2,
      ),
    )
    // Never export SQL text, bindings or profile identifiers in profiling artifacts.
    for (const plan of [...measured, ...coveragePlans]) {
      for (const shape of [plan.custom, plan.generic]) {
        expect(
          shape.nodes.filter(
            (node) =>
              node['Relation Name'] === 'profile_allocations' && node['Node Type'] === 'Seq Scan',
          ),
        ).toEqual([])
      }
    }
  }, 60_000)
})
