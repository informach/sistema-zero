import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GrantManualEntitlementService } from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import { buildApp, seedSampleCourse } from '../helpers'

for (const status of ['review', 'inactive', 'shorter'] as const)
  test(`Mural trial requires a proved parent: ${status}`, async () => {
    const f = buildApp()
    const owner = randomUUID(),
      sourceId = `scholarship:${randomUUID()}`
    const course = seedSampleCourse(f.courses, 'parent-gift-proof', 'published', 'kids')
    const origin = { kind: 'admin' as const, actorId: randomUUID() }
    const service = new GrantManualEntitlementService({
      catalog: f.catalog,
      courses: f.courses,
      entitlements: f.entitlements,
      clock: () => f.clockRef.now,
      newId: randomUUID,
      grantWriter: {
        commit: async ({ items }) =>
          (await f.entitlements.saveMany([...items])) ? 'committed' : 'conflict',
      },
    })
    const expiresAt = new Date(f.clockRef.now.getTime() + 3 * 86400000)
    await service.execute(
      {
        mode: 'course',
        userId: owner,
        courseRef: course.slug,
        sourceId,
        expiresAt,
        requirePublishedAudience: 'kids',
      },
      origin,
    )
    const read = f.entitlements.readAccessByIds.bind(f.entitlements)
    f.entitlements.readAccessByIds = async (accountId, ids, at) =>
      new Map(
        [...(await read(accountId, ids, at))].map(([id, model]) => [
          id,
          model &&
            EntitlementReadModel.capture(
              model.toSnapshot(),
              status === 'shorter'
                ? {
                    status: 'active',
                    authority: 'independent',
                    evaluatedAt: at.toISOString(),
                    window: {
                      startsAt: model.toSnapshot().grantedAt.toISOString(),
                      endsAt: new Date(at.getTime() + 86400000).toISOString(),
                    },
                  }
                : { status, evaluatedAt: at.toISOString(), reason: 'fixture-unqualified-parent' },
            ),
        ]),
      )
    await expect(
      service.execute(
        {
          mode: 'mural_trial',
          userId: owner,
          courseRef: course.slug,
          sourceId,
          expiresAt,
          audience: 'kids',
        },
        origin,
      ),
    ).rejects.toMatchObject({
      code: status === 'review' ? 'ENTITLEMENT_ACCESS_UNAVAILABLE' : 'ENTITLEMENT_CONFLICT',
    })
    expect(await f.entitlements.listByUserId(owner)).toHaveLength(1)
  })
