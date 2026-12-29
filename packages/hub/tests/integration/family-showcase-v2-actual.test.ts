import { describe, expect, test } from 'bun:test'
import { DomainError } from '@sistemazero/core/errors'
import { Elysia } from 'elysia'
import { ReadFamilyShowcaseRosterV2Service } from '../../../auth/src/application/family/read-family-showcase-roster-v2.service'
import { DrizzleFamilyShowcaseRosterV2Repository } from '../../../auth/src/infrastructure/persistence/drizzle/family-showcase-roster-v2.repository'
import { familyShowcaseRosterV2Routes } from '../../../auth/src/interfaces/http/routes/family-showcase-roster-v2.routes'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { AdultAuthorNames } from '../../src/application/adult-author-names'
import { FamilyShowcaseService } from '../../src/application/showcase/family-showcase.service'
import { createFamilyShowcaseRosterV2HttpGateway } from '../../src/infrastructure/gateways/family-showcase-roster-v2-http.gateway'
import { readFamilyShowcase } from '../../src/infrastructure/persistence/drizzle/family-showcase.reader'
import { adultSubject, familyShowcaseHubFixture } from '../support/family-showcase-v2-fixture'

async function rejection(work: Promise<unknown>) {
  try {
    await work
    return 'success'
  } catch (error) {
    return error instanceof DomainError ? error.code : 'unexpected'
  }
}
const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
/** Auth e Hub reais, TCP e dois GUIDs. Só a projeção de nomes é um dublê declarado. */
describe.skipIf(!base)('Auth HTTP V2 → Hub SQL', () => {
  test('sessão emitida pelo Auth qualifica leitura; revogação e indisponibilidade não fazem fallback', async () => {
    if (!base) throw new Error('URL ausente')
    const auth = await familyShowcaseAuthFixture(base)
    let hub: Awaited<ReturnType<typeof familyShowcaseHubFixture>>
    try {
      hub = await familyShowcaseHubFixture(base)
    } catch (error) {
      await auth.close()
      throw error
    }
    const app = new Elysia().use(
      familyShowcaseRosterV2Routes({
        service: new ReadFamilyShowcaseRosterV2Service(
          new DrizzleFamilyShowcaseRosterV2Repository(auth.connection.db),
        ),
        internalToken: 'synthetic-fam05',
      }),
    )
    const server = Bun.serve({ port: 0, fetch: app.fetch })
    try {
      const current = await auth.session(),
        guard = await auth.guarded(current.userId),
        id = await hub.publish(adultSubject(current.userId), 'kids'),
        childId = await hub.publish(guard.subject, 'adult')
      await auth.connection.sql`delete from auth.users where id=${guard.creator.id}`
      const roster = createFamilyShowcaseRosterV2HttpGateway({
        baseUrl: `http://127.0.0.1:${server.port}`,
        internalToken: 'synthetic-fam05',
        timeoutMs: 2000,
      })
      const service = new FamilyShowcaseService({
        roster,
        threads: {
          listFamilyShowcase: (context, limit, cursor) =>
            readFamilyShowcase(hub.connection.db, context, limit, cursor),
        },
        adultNames: new AdultAuthorNames({
          async read() {
            return new Map()
          },
        }),
        members: {},
      })
      const actor = {
        userId: current.userId,
        sessionId: current.sessionId,
        sessionExpiresAt: current.sessionExpiresAt,
      }
      expect((await service.execute(actor)).items.map((i) => i.threadId)).toEqual([childId, id])
      await auth.connection
        .sql`update auth.profile_guardians set state='revoked',ends_at=now() where profile_id=${guard.id}`
      expect((await service.execute(actor)).items.map((i) => i.threadId)).toEqual([id])
      await auth.connection
        .sql`update auth.refresh_token_families set revoked_at=now() where id=${current.sessionId}`
      expect(await rejection(service.execute(actor))).toBe('ACCESS_DENIED')
      const wrong = createFamilyShowcaseRosterV2HttpGateway({
        baseUrl: `http://127.0.0.1:${server.port}`,
        internalToken: 'wrong',
        timeoutMs: 2000,
      })
      await expect(
        new FamilyShowcaseService({
          roster: wrong,
          threads: {
            listFamilyShowcase: async () => ({ items: [], hasMore: false, nextCursor: null }),
          },
          adultNames: new AdultAuthorNames(),
          members: {},
        }).execute(actor),
      ).rejects.toMatchObject({ code: 'ACCESS_UNAVAILABLE' })
    } finally {
      server.stop(true)
      await auth.close()
      await hub.close()
    }
  }, 30000)
})
