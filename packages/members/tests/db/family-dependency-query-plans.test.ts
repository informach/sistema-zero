/** Cloud-only query profiling on an isolated migrated database, with synthetic volume. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import type { GrantSource } from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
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
  'Relation Name': z.string().optional(),
  'Index Name': z.string().optional(),
  'Plan Rows': z.number().optional(),
  'Actual Rows': z.number().optional(),
  'Actual Loops': z.number().optional(),
  'Shared Hit Blocks': z.number().optional(),
  'Shared Read Blocks': z.number().optional(),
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
            startsAt: at.toISOString(),
            endsAt: null,
            policyVersion: PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      at,
    )
    const sql = database.connection.sql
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
    await sql`analyze members.profile_allocations`
    await sql`analyze members.access_grant_sources`
    await sql`analyze members.access_grants`
    const queries: z.infer<typeof CapturedQuery>[] = []
    let capturing = true
    const db = drizzle(sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query, params) {
          if (capturing && query.startsWith('select ') && query.includes('"profile_allocations"'))
            queries.push(CapturedQuery.parse({ query, params }))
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
    capturing = false
    expect(first).toHaveLength(20)
    expect(first[0]?.profileId).toBe(target)
    expect(queries.length).toBeGreaterThan(0)
    expect(queries.length).toBeLessThanOrEqual(2)
    await run() // Warmup before ten measured, sequential samples.
    const elapsed: number[] = []
    for (let sample = 0; sample < 10; sample++) {
      const started = performance.now()
      expect(await run()).toEqual(first)
      elapsed.push(performance.now() - started)
    }
    const measured = []
    for (const query of queries) {
      const custom = summarize(
        await sql.unsafe(`explain (analyze,buffers,format json) ${query.query}`, query.params),
      )
      const generic = summarize(
        await sql.unsafe(`explain (generic_plan,format json) ${query.query}`).simple(),
      )
      measured.push({ custom, generic })
    }
    elapsed.sort((a, b) => a - b)
    await mkdir('.cache', { recursive: true })
    await Bun.write(
      '.cache/familia-financial-plans.json',
      JSON.stringify(
        {
          sha: process.env.GITHUB_SHA ?? null,
          population: volume + 1,
          returned: first.length,
          queryCount: queries.length,
          samples: elapsed.length,
          sequentialP50Ms: elapsed[4],
          sequentialP95Ms: elapsed[9],
          plans: measured,
        },
        null,
        2,
      ),
    )
    // Never export SQL text, bindings or profile identifiers in profiling artifacts.
    for (const plan of measured) {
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
