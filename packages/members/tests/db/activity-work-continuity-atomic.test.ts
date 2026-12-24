import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { grantResourceCovers, ResourceRefSchema } from '@sistemazero/core/access-rights'
import {
  ActivityPlayerViewSchema,
  LearnerLibraryPageSchema,
} from '@sistemazero/core/activity-attempts'
import { and, eq, sql } from 'drizzle-orm'
import { AccessSourceCommandSchema } from '../../src/domain/access-rights/source-command'
import { accessResourceCoverageSql } from '../../src/infrastructure/persistence/drizzle/access-resource-coverage'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import {
  accessGrants,
  accessWorkStarts,
  activityAttemptOperations,
  activityAttempts,
  sharedLearningParticipants,
} from '../../src/infrastructure/persistence/drizzle/schema'
import {
  type ActivityPlayerHarness,
  openActivityPlayerHarness,
} from '../support/activity-player-harness'
import { accessRightsDatabaseUrl } from './access-rights-database'

/** PG + actual editorial/rights/HTTP services; Auth is the labeled harness double. */
describe.skipIf(!accessRightsDatabaseUrl)('FAM-17: original start receipt is atomic', () => {
  let h: ActivityPlayerHarness
  let afterPrepared: (() => Promise<void>) | undefined
  const DAY = 86_400_000
  beforeAll(async () => {
    h = await openActivityPlayerHarness({
      afterStartPrepared: async () => {
        await afterPrepared?.()
      },
    })
  }, 120_000)
  afterAll(async () => {
    await h?.close()
  }, 30_000)

  async function fixture(familyLicense = false, catalog = false) {
    const published = await h.authoring.publishedLibrary(),
      familyId = randomUUID(),
      kid = h.child(familyId)
    const rights = new DrizzleAccessRightsRepository(h.db)
    const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const allocationId = randomUUID()
    if (familyLicense) {
      const beneficiary = { kind: 'family' as const, familyId }
      await rights.applySource(
        AccessSourceCommandSchema.parse({
          operationId: randomUUID(),
          expectedVersion: 0,
          source,
          beneficiary,
          profileCapacity: 2,
          state: 'confirmed',
          grants: [
            {
              id: randomUUID(),
              source,
              beneficiary,
              resource: catalog
                ? { kind: 'digital_catalog', audience: 'family' }
                : {
                    kind: 'activity_library',
                    libraryId: published.library.id,
                    catalogAudience: 'family',
                  },
              actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
              startsAt: new Date(h.now().getTime() - 60_000).toISOString(),
              endsAt: new Date(h.now().getTime() + 2 * DAY).toISOString(),
              policyVersion: 'fam17-real-fixture',
              status: 'active',
            },
          ],
        }),
        h.now(),
      )
      await rights.allocate(
        { operationId: randomUUID(), allocationId, source, profileId: kid.profileId },
        h.now(),
      )
    } else await h.grantLibrary(published.library.id, kid.profileId, 2)
    const listed = await h.call(h.studentHeaders(kid), 'GET', '/members/activity-libraries')
    const card = LearnerLibraryPageSchema.parse(listed.body).items.find(
      (item) => item.libraryId === published.library.id,
    )
    const variant = published.activity.publication.variants.find((item) => item.audience === 'home')
    if (!card || !variant) throw new Error('Missing licensed fixture')
    const command = {
      operationId: randomUUID(),
      revisionId: published.activity.revision.id,
      variantId: variant.id,
      origin: { kind: 'family_library', libraryLicenseId: card.libraryLicenseId },
    }
    const start = () => h.call(h.studentHeaders(kid), 'POST', '/members/activity-attempts', command)
    return { published, kid, command, start, variant, card, rights, allocationId }
  }

  async function breakStartInsert() {
    await h.db.execute(sql`create function members.fam17_reject_start() returns trigger language plpgsql as $$
      begin raise exception 'FAM17 deterministic start receipt failure'; end $$`)
    await h.db.execute(sql`create trigger fam17_reject_start before insert on members.access_work_starts
      for each row execute function members.fam17_reject_start()`)
  }
  async function restoreStartInsert() {
    await h.db.execute(sql`drop trigger if exists fam17_reject_start on members.access_work_starts`)
    await h.db.execute(sql`drop function if exists members.fam17_reject_start()`)
  }

  test('failed continuity INSERT rolls back new attempt and its accepted operation', async () => {
    const { kid, command, start } = await fixture()
    await breakStartInsert()
    try {
      const response = await start()
      expect(
        await h.db
          .select()
          .from(activityAttempts)
          .where(eq(activityAttempts.profileId, kid.profileId)),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(activityAttemptOperations)
          .where(
            and(
              eq(activityAttemptOperations.actorId, kid.profileId),
              eq(activityAttemptOperations.operationId, command.operationId),
            ),
          ),
      ).toHaveLength(0)
      expect(response.status).toBe(503)
    } finally {
      await restoreStartInsert()
    }
    const recovered = await start()
    expect(recovered.status).toBe(200)
    const attempt = ActivityPlayerViewSchema.parse(recovered.body).attempt
    expect(
      await h.db
        .select()
        .from(accessWorkStarts)
        .where(eq(accessWorkStarts.profileId, kid.profileId)),
    ).toHaveLength(1)
    expect((await start()).body.attempt).toEqual(recovered.body.attempt)
    expect(attempt.id).toBeTruthy()
  }, 15_000)
  test('failed successor start receipt rolls back abandonment and the new attempt', async () => {
    const { kid, start } = await fixture()
    const first = ActivityPlayerViewSchema.parse((await start()).body).attempt
    const operationId = randomUUID()
    await breakStartInsert()
    try {
      const result = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/activity-attempts/${first.id}/restarts`,
        { operationId, expectedVersion: first.version, reason: 'learner_restart' },
      )
      expect(result.status).toBe(503)
      const rows = await h.db
        .select()
        .from(activityAttempts)
        .where(eq(activityAttempts.profileId, kid.profileId))
      expect(rows).toHaveLength(1)
      expect(rows[0]?.state).toBe('created')
      expect(rows[0]?.version).toBe(first.version)
      expect(
        await h.db
          .select()
          .from(activityAttemptOperations)
          .where(
            and(
              eq(activityAttemptOperations.actorId, kid.profileId),
              eq(activityAttemptOperations.operationId, operationId),
            ),
          ),
      ).toHaveLength(0)
    } finally {
      await restoreStartInsert()
    }
  }, 15_000)

  test('failed join start receipt rolls back the participant and child attempt together', async () => {
    const { kid, published, variant, card } = await fixture()
    const sibling = h.child(h.state.families.get(kid.profileId))
    await h.grantLibrary(published.library.id, sibling.profileId)
    const parent = h.parentOf(kid, sibling)
    const created = await h.call(
      h.parentHeaders(parent),
      'POST',
      '/members/parents/shared-learning-sessions',
      {
        operationId: randomUUID(),
        revisionId: published.activity.revision.id,
        variantId: variant.id,
        profileIds: [kid.profileId, sibling.profileId],
      },
    )
    expect(created.status).toBe(200)
    const id = String(created.body.id),
      operationId = randomUUID()
    await breakStartInsert()
    try {
      const result = await h.call(
        h.studentHeaders(kid),
        'POST',
        `/members/shared-learning-sessions/${id}/join`,
        {
          operationId,
          libraryLicenseId: card.libraryLicenseId,
        },
      )
      expect(result.status).toBe(503)
      expect(
        await h.db
          .select()
          .from(activityAttempts)
          .where(eq(activityAttempts.profileId, kid.profileId)),
      ).toHaveLength(0)
      const [participant] = await h.db
        .select()
        .from(sharedLearningParticipants)
        .where(
          and(
            eq(sharedLearningParticipants.sessionId, id),
            eq(sharedLearningParticipants.profileId, kid.profileId),
          ),
        )
      expect(participant?.status).toBe('invited')
      expect(participant?.attemptId).toBeNull()
      expect(
        await h.db
          .select()
          .from(activityAttemptOperations)
          .where(
            and(
              eq(activityAttemptOperations.actorId, kid.profileId),
              eq(activityAttemptOperations.operationId, operationId),
            ),
          ),
      ).toHaveLength(0)
    } finally {
      await restoreStartInsert()
    }
  }, 15_000)

  test('allocation released after preparation cannot be replaced by another positive grant', async () => {
    const { kid, published, rights, allocationId, start } = await fixture(true)
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    afterPrepared = async () => {
      entered.resolve()
      await release.promise
    }
    const pending = start()
    try {
      await entered.promise
      await rights.release({ operationId: randomUUID(), allocationId, expectedVersion: 1 }, h.now())
      // Another current source is real, but it was not the source of the admitted decision.
      await h.grantLibrary(published.library.id, kid.profileId)
      release.resolve()
      expect((await pending).status).toBe(403)
      expect(
        await h.db
          .select()
          .from(activityAttempts)
          .where(eq(activityAttempts.profileId, kid.profileId)),
      ).toHaveLength(0)
      expect(
        await h.db
          .select()
          .from(accessWorkStarts)
          .where(eq(accessWorkStarts.profileId, kid.profileId)),
      ).toHaveLength(0)
    } finally {
      release.resolve()
      await Promise.allSettled([pending])
      afterPrepared = undefined
    }
  }, 15_000)

  for (const catalog of [false, true])
    test(`replay and end of coverage: ${catalog ? 'digital catalogue source' : 'explicit library source'}`, async () => {
      const { kid, start } = await fixture(true, catalog)
      const originalTime = h.now(),
        sourceEnd = originalTime.getTime() + 2 * DAY
      try {
        expect((await start()).status).toBe(200)
        const [receipt] = await h.db
          .select()
          .from(accessWorkStarts)
          .where(eq(accessWorkStarts.profileId, kid.profileId))
        expect(receipt?.startedAt.getTime()).toBe(originalTime.getTime())
        h.setNow(new Date(originalTime.getTime() + 1000))
        expect((await start()).status).toBe(200)
        const [replayed] = await h.db
          .select()
          .from(accessWorkStarts)
          .where(eq(accessWorkStarts.profileId, kid.profileId))
        expect(replayed?.startedAt.getTime()).toBe(receipt?.startedAt.getTime())
        h.setNow(new Date(sourceEnd + 5 * DAY))
        expect(await h.continuity.runCycle()).toBeGreaterThan(0)
        const grants = await h.db
          .select()
          .from(accessGrants)
          .where(
            and(
              eq(accessGrants.beneficiaryId, kid.profileId),
              eq(accessGrants.sourceKind, 'work_continuity'),
            ),
          )
        if (catalog) {
          expect(grants).toHaveLength(0)
          const [attempt] = await h.db
            .select()
            .from(activityAttempts)
            .where(eq(activityAttempts.profileId, kid.profileId))
          expect(attempt).toBeDefined()
          expect(
            (
              await h.call(
                h.studentHeaders(kid),
                'GET',
                `/members/activity-attempts/${attempt?.id}`,
              )
            ).status,
          ).toBe(403)
          expect(await h.continuity.runCycle()).toBe(0)
          return
        }
        expect(grants.find((item) => item.actions.includes('edit'))?.endsAt?.getTime()).toBe(
          sourceEnd + 30 * DAY,
        )
        expect(grants.find((item) => item.actions.includes('export'))?.endsAt?.getTime()).toBe(
          sourceEnd + 90 * DAY,
        )
        expect(grants.every((grant) => grant.resource.kind === 'activity_attempt')).toBe(true)
        expect(await h.continuity.runCycle()).toBe(0)
      } finally {
        h.setNow(originalTime)
      }
    }, 15_000)
  test('SQL resource join is identical to the Core coverage rule for synthetic resource pairs', async () => {
    const id = randomUUID()
    const refs = [
      { kind: 'digital_catalog', audience: 'family' },
      { kind: 'course', courseId: id },
      { kind: 'activity_library', libraryId: id, catalogAudience: 'family' },
      { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' },
      { kind: 'activity_attempt', attemptId: id },
      { kind: 'free_tool', tool: 'studio' },
      { kind: 'journey', audience: 'kids' },
      { kind: 'arquipelago', worldRef: 'vagalume' },
      { kind: 'activity_library', libraryId: id, catalogAudience: 'institution' },
    ].map((ref) => ResourceRefSchema.parse(ref))
    const pairs = refs.flatMap((granted) => refs.map((requested) => ({ granted, requested })))
    const values = sql.join(
      pairs.map(
        (pair, index) =>
          sql`(${index}::int, ${JSON.stringify(pair.granted)}::jsonb, ${JSON.stringify(pair.requested)}::jsonb)`,
      ),
      sql`, `,
    )
    const rows = await h.db.execute<{ id: number; allowed: boolean }>(sql`
      select id, ${accessResourceCoverageSql(sql`pairs.granted`, sql`pairs.requested`)} as allowed
      from (values ${values}) pairs(id,granted,requested) order by id`)
    expect(Array.from(rows).map((row) => row.allowed)).toEqual(
      pairs.map(({ granted, requested }) => grantResourceCovers(granted, requested)),
    )
  }, 15_000)
})
