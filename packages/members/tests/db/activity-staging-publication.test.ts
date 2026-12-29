import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { activityLibraryFixture } from '../support/activity-library-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('publicação editorial em homologação', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const actor = randomUUID()
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('staging registra o autor real como aprovador e publica revisão imutável', async () => {
    const repository = new DrizzleActivityLibraryRepository(
      database.connection.db,
      () => new Date(),
      {
        id: 'f634cff6-aafb-4804-8b69-172fad4e946e',
        name: 'staging',
      },
    )
    const fixture = activityLibraryFixture(repository, { author: actor, reviewer: actor })
    const library = await fixture.library()
    const result = await fixture.publishApproved(library)
    expect(result.review.reviewerId).toBe(actor)
    expect(result.revision.approvedBy).toBe(actor)
    expect(result.revision.publishedBy).toBe(actor)
    expect((await repository.listRevisions(result.draft.activityId))[0]?.current).toBe(true)
    // Uma revisão criada em homologação não habilita publicação pelo autor na política padrão.
    const production = new DrizzleActivityLibraryRepository(
      database.connection.db,
      () => new Date(),
    )
    await expect(
      production.publish(actor, {
        requestId: randomUUID(),
        draftId: result.draft.id,
        expectedVersion: result.draft.version,
        expectedCurrentRevisionId: result.revision.id,
        previewId: result.preview.id,
        contentSha256: result.preview.contentSha256,
        reviewId: result.review.id,
      }),
    ).rejects.toMatchObject({ code: 'SELF_REVIEW' })
  })

  test('produção recusa a aprovação do próprio autor', async () => {
    const repository = new DrizzleActivityLibraryRepository(
      database.connection.db,
      () => new Date(),
      {
        id: 'production',
        name: 'production',
      },
    )
    const fixture = activityLibraryFixture(repository, { author: actor, reviewer: actor })
    await expect(fixture.approvedPreview(await fixture.library())).rejects.toMatchObject({
      code: 'SELF_REVIEW',
    })
  })

  test('staging continua recusando prévia vencida', async () => {
    const repository = new DrizzleActivityLibraryRepository(
      database.connection.db,
      () => new Date(),
      {
        id: 'f634cff6-aafb-4804-8b69-172fad4e946e',
        name: 'staging',
      },
    )
    const fixture = activityLibraryFixture(repository, { author: actor, reviewer: actor })
    const library = await fixture.library()
    const result = await fixture.approvedPreview(library)
    await repository.saveDraft(actor, {
      requestId: randomUUID(),
      draftId: result.draft.id,
      expectedVersion: result.draft.version,
      content: { ...result.draft.content, title: 'Nova autoria de homologação' },
    })
    await expect(
      repository.publish(actor, {
        requestId: randomUUID(),
        draftId: result.draft.id,
        expectedVersion: result.draft.version + 1,
        expectedCurrentRevisionId: null,
        previewId: result.preview.id,
        contentSha256: result.preview.contentSha256,
        reviewId: result.review.id,
      }),
    ).rejects.toMatchObject({ code: 'PREVIEW_STALE' })
  })
})
