/** Cloud-only SQL profile. Volume, demo inventory and Auth records are synthetic, without user data. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { drizzle } from 'drizzle-orm/postgres-js'
import type { z } from 'zod'
import { CurrentFamilyDependencyService } from '../../src/application/access-rights/current-family-dependency.service'
import { AccessEvidenceUnavailableError } from '../../src/domain/access-rights/access-evidence.errors'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import type { ActivityDemoRecord } from '../../src/domain/activity-demos/demo'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import {
  DrizzleAccessRightsRepository,
  readProfileGrantEvidenceBatchOn,
} from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { accessSqlBudget } from '../../src/infrastructure/persistence/drizzle/access-sql-budget'
import {
  lockDemoWorkSources,
  readActivityDemoCapabilitiesOn,
} from '../../src/infrastructure/persistence/drizzle/activity-demo-continuity'
import { DrizzleCurrentDemoDependencyReader } from '../../src/infrastructure/persistence/drizzle/current-demo-dependency.reader'
import { schema } from '../../src/infrastructure/persistence/drizzle/schema'
import { CapturedQuery, sequentialSamples, summarize } from '../support/query-plan-profiling'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)(
  'native demo SQL plans with unrelated work volume',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test('source fencing reads a shared demo inventory in a bounded batch', async () => {
      const profiles = 32,
        now = new Date(),
        source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
        familyId = randomUUID(),
        grantId = randomUUID(),
        profileId = randomUUID()
      const demo: ActivityDemoRecord = {
        id: randomUUID(),
        accountId: randomUUID(),
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
        variantId: randomUUID(),
        operationId: randomUUID(),
        createdAt: now,
      }
      const resource = {
        kind: 'activity_library' as const,
        libraryId: demo.libraryId,
        catalogAudience: 'family' as const,
      }
      await new DrizzleAccessRightsRepository(database.connection.db).applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary: { kind: 'family', familyId },
          state: 'confirmed',
          profileCapacity: profiles,
          grants: [
            {
              id: grantId,
              source,
              beneficiary: { kind: 'family', familyId },
              resource,
              actions: ['read', 'edit'],
              startsAt: now.toISOString(),
              endsAt: null,
              policyVersion: 'synthetic-demo-lock-profile-v1',
              status: 'active',
            },
          ],
        },
        now,
      )
      const sql = database.connection.sql
      await sql`insert into members.profile_allocations
        (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,starts_at)
        select gen_random_uuid(),'purchase',${source.id}::uuid,'family',${familyId}::uuid,
          case when n=1 then ${profileId}::uuid else gen_random_uuid() end,1,'active',${now.toISOString()}::timestamptz
        from generate_series(1,${profiles}) n`
      await sql`insert into members.access_work_starts
        (id,profile_id,owner,work,licensed_resource,source_kind,source_id,first_grant_id,started_at,allowed_actions,created_at)
        select gen_random_uuid(),a.profile_id,${JSON.stringify({ kind: 'adult_account', accountId: demo.accountId })}::jsonb,
          ${JSON.stringify({ kind: 'activity_demo', demoId: demo.id, accountId: demo.accountId })}::jsonb,
          ${JSON.stringify(resource)}::jsonb,'purchase',${source.id}::uuid,${grantId}::uuid,
          ${now.toISOString()}::timestamptz,'["edit","read"]'::jsonb,${now.toISOString()}::timestamptz
        from members.profile_allocations a where a.source_id=${source.id}::uuid`
      let capture = true,
        evidenceReads = 0
      const lockedSources: string[] = []
      const db = drizzle(sql, {
        schema,
        casing: 'snake_case',
        logger: {
          logQuery(query, params) {
            if (!capture) return
            if (/^\s*select\b/i.test(query) && query.includes('from "members"."access_grants"'))
              evidenceReads++
            if (query.includes('pg_advisory_xact_lock'))
              for (const value of params) if (typeof value === 'string') lockedSources.push(value)
          },
        },
      })
      const read = () =>
        db.transaction((tx) => lockDemoWorkSources(tx, demo, profileId, async () => {}))
      await read()
      capture = false
      const samples = await sequentialSamples(read, () => {})
      await mkdir('.cache', { recursive: true })
      await Bun.write(
        '.cache/familia-demo-lock-plans.json',
        JSON.stringify(
          {
            sha: process.env.GITHUB_SHA ?? null,
            profiles,
            evidenceReads,
            lockedSources,
            samples: samples.length,
            sequentialP50Ms: samples[4],
            sequentialP95Ms: samples[9],
          },
          null,
          2,
        ),
      )
      expect(lockedSources).toEqual([`access-source:purchase:${source.id}`])
      expect(evidenceReads).toBe(1)
      expect(await readProfileGrantEvidenceBatchOn(db, [], async () => {})).toEqual(new Map())
      await sql`insert into members.access_grants
        (id,source_kind,source_id,source_version,beneficiary_kind,beneficiary_id,resource,actions,starts_at,ends_at,policy_version,status)
        select gen_random_uuid(),g.source_kind,g.source_id,g.source_version,g.beneficiary_kind,g.beneficiary_id,
          g.resource,g.actions,g.starts_at,g.ends_at,g.policy_version,g.status
        from members.access_grants g cross join generate_series(1,1000)
        where g.id=${grantId}::uuid`
      await expect(
        readProfileGrantEvidenceBatchOn(db, [profileId], async () => {}, undefined, resource),
      ).rejects.toBeInstanceOf(AccessEvidenceUnavailableError)
    }, 60_000)

    test('one demo keeps its native financial coverage among twenty thousand unrelated works', async () => {
      const volume = 20_000,
        DAY = 86_400_000,
        at = new Date(),
        clock = () => new Date()
      const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
      const familyId = randomUUID(),
        grantId = randomUUID(),
        profileId = randomUUID()
      const start = new Date(at.getTime() - DAY / 2),
        cut = new Date(at.getTime() + 2 * DAY).toISOString()
      const demo: ActivityDemoRecord = {
        id: randomUUID(),
        accountId: randomUUID(),
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
        variantId: randomUUID(),
        operationId: randomUUID(),
        createdAt: start,
      }
      const work = { kind: 'activity_demo', demoId: demo.id, accountId: demo.accountId }
      const resource = {
        kind: 'activity_library',
        libraryId: demo.libraryId,
        catalogAudience: 'family',
      }
      await new DrizzleAccessRightsRepository(database.connection.db).applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary: { kind: 'family', familyId },
          state: 'confirmed',
          profileCapacity: volume + 1,
          grants: [
            {
              id: grantId,
              source,
              beneficiary: { kind: 'family', familyId },
              resource: { kind: 'digital_catalog', audience: 'family' },
              actions: ['read', 'start', 'edit', 'export'],
              startsAt: new Date(at.getTime() - 2 * DAY).toISOString(),
              endsAt: null,
              policyVersion: PURCHASE_FULFILLMENT_POLICY,
              status: 'active',
            },
          ],
        },
        at,
      )
      const sql = database.connection.sql
      await sql`insert into members.profile_allocations
      (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,starts_at)
      select gen_random_uuid(),'purchase',${source.id}::uuid,'family',${familyId}::uuid,gen_random_uuid(),1,'active',${new Date(at.getTime() - DAY).toISOString()}::timestamptz
      from generate_series(1,${volume})`
      await sql`insert into members.profile_allocations
      (id,source_kind,source_id,beneficiary_kind,beneficiary_id,profile_id,version,state,starts_at)
      values(gen_random_uuid(),'purchase',${source.id}::uuid,'family',${familyId}::uuid,${profileId}::uuid,1,'active',${new Date(at.getTime() - DAY).toISOString()}::timestamptz)`
      await sql`insert into members.access_work_starts
      (id,profile_id,owner,work,licensed_resource,source_kind,source_id,first_grant_id,started_at,allowed_actions,created_at)
      select gen_random_uuid(),a.profile_id,jsonb_build_object('kind','adult_account','accountId',a.profile_id),
        jsonb_build_object('kind','activity_demo','demoId',gen_random_uuid(),'accountId',a.profile_id),
        ${JSON.stringify(resource)}::jsonb,'purchase',${source.id}::uuid,${grantId}::uuid,${start.toISOString()}::timestamptz,
        ' ["edit","read","export"]'::jsonb,${start.toISOString()}::timestamptz
      from members.profile_allocations a where a.source_id=${source.id}::uuid and a.profile_id<>${profileId}::uuid`
      await sql`insert into members.access_work_starts
      (id,profile_id,owner,work,licensed_resource,source_kind,source_id,first_grant_id,started_at,allowed_actions,created_at)
      values(gen_random_uuid(),${profileId}::uuid,${JSON.stringify({ kind: 'adult_account', accountId: demo.accountId })}::jsonb,
        ${JSON.stringify(work)}::jsonb,${JSON.stringify(resource)}::jsonb,'purchase',${source.id}::uuid,
        ${grantId}::uuid,${start.toISOString()}::timestamptz,'["edit","read","export"]'::jsonb,${start.toISOString()}::timestamptz)`
      await sql`analyze members.access_work_starts`
      await sql`analyze members.profile_allocations`
      await sql`analyze members.access_grants`
      await sql`analyze members.access_grant_sources`
      const queries: z.infer<typeof CapturedQuery>[] = []
      let capturing = true,
        sqlReadCount = 0
      const db = drizzle(sql, {
        schema,
        casing: 'snake_case',
        logger: {
          logQuery(query, params) {
            if (!capturing || !/^\s*(select|with)\b/i.test(query) || query.includes('set_config('))
              return
            sqlReadCount++
            if (query.includes('"access_work_starts"'))
              queries.push(CapturedQuery.parse({ query, params }))
          },
        },
      })
      const dependency = new DrizzleCurrentDemoDependencyReader(
        db,
        new CurrentFamilyDependencyService({
          clock,
          facts: {
            async read(request) {
              return {
                source: 'auth-family-dependency-facts-v1',
                request,
                checkedAt: request.window.checkedAt,
                validUntil: request.window.validUntil,
                records: request.profileIds.map((id) => ({
                  state: 'known',
                  profileId: id,
                  familyId,
                  profileAgeVersion: 9,
                  dependentUntil: cut,
                })),
              }
            },
          },
        }),
      )
      const read = async () => {
        const window = createAuthorityWindow({
          clock,
          unavailable: () => new FamilyDependencyUnavailableError(),
        })
        const facts = await dependency.prepare(demo.id, window, {
          accountId: demo.accountId,
          profileId,
        })
        const result = await db.transaction(
          async (tx) => {
            const budget = accessSqlBudget(tx, {
              remainingMs: () => window.remainingMs(),
              assertCurrent: () => window.current(),
            })
            const view = await readActivityDemoCapabilitiesOn(
              tx,
              demo,
              profileId,
              clock(),
              budget,
              facts,
            )
            window.current()
            return view
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        )
        window.current()
        return result
      }
      const verify = (value: Awaited<ReturnType<typeof read>>) => {
        expect(value).toMatchObject({
          state: 'active',
          canRead: true,
          canEdit: true,
          readUntil: cut,
          editUntil: cut,
        })
      }
      verify(await read())
      capturing = false
      expect(queries.length).toBeGreaterThan(0)
      const elapsed = await sequentialSamples(read, verify)
      const plans = []
      for (const query of queries)
        plans.push({
          custom: summarize(
            await sql.unsafe(`explain(analyze,buffers,format json) ${query.query}`, query.params),
          ),
          generic: summarize(
            await sql.unsafe(`explain(generic_plan,format json) ${query.query}`).simple(),
          ),
        })
      const [engine] = await sql<
        { version: string }[]
      >`select current_setting('server_version') as version`
      if (!engine) throw new Error('Missing measured PostgreSQL version')
      await mkdir('.cache', { recursive: true })
      await Bun.write(
        '.cache/familia-demo-plans.json',
        JSON.stringify(
          {
            sha: process.env.GITHUB_SHA ?? null,
            postgresVersion: engine.version,
            unrelatedWorks: volume,
            targetWorks: 1,
            sqlReadCount,
            profiledQueryCount: queries.length,
            samples: elapsed.length,
            sequentialP50Ms: elapsed[4],
            sequentialP95Ms: elapsed[9],
            plans,
            qualification:
              'SQL only; synthetic native inventory and Auth records, no user flow or external Auth latency',
          },
          null,
          2,
        ),
      )
      for (const plan of plans) {
        for (const shape of [plan.custom, plan.generic]) {
          expect(
            shape.nodes.filter(
              (node) =>
                node['Relation Name'] === 'access_work_starts' && node['Node Type'] === 'Seq Scan',
            ),
          ).toEqual([])
        }
      }
    }, 60_000)
  },
)
