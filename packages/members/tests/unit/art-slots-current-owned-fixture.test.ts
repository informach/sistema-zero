/** Fixture contract regression, not integrated Auth/SQL/object storage or a browser rehearsal. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  currentOwnedLessonPath,
  currentOwnedLessonReplySchema,
} from '@sistemazero/core/creations/current-owned-lesson'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio'
import {
  buildApp,
  grantLifetime,
  seedSampleCourse,
} from '../support/art-slots-current-owned-fixture'

function addStudio(env: ReturnType<typeof buildApp>, lessonId: string) {
  const block = {
    id: randomUUID(),
    lessonId,
    kind: 'studio' as const,
    sortOrder: 4,
    contentRevision: 'synthetic-art-slots-studio-v1',
    content: { kind: 'studio' as const, initialProject: null },
  }
  env.courses.blocks.push(block)
  return block
}

function setup() {
  const actor = {
      kind: 'adult_account' as const,
      accountId: randomUUID(),
      sessionId: randomUUID(),
      sessionExpiresAt: new Date(Date.now() + 3600000).toISOString(),
    },
    token = 'synthetic-art-slots-private-token',
    env = buildApp({ internalToken: token, currentOwnedLessonFixture: actor }),
    { lessonIds, slug } = seedSampleCourse(
      env.courses,
      `art-slots-${randomUUID()}`,
      'published',
      'adult',
    ),
    block = addStudio(env, lessonIds[0])
  grantLifetime(env.entitlements, {
    userId: actor.accountId,
    courseRef: slug,
  })
  const send = (
    operation: Parameters<typeof currentOwnedLessonPath>[0],
    input: unknown,
    override: unknown = actor,
  ) =>
    env.app.handle(
      new Request(`http://members${currentOwnedLessonPath(operation)}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': token,
          'x-consumer-id': 'member-shell',
        },
        body: JSON.stringify({ requestId: randomUUID(), actor: override, input }),
      }),
    )
  return { env, actor, block, send }
}
test('art-slots composes real private reserve/confirm/read over its actual course and shared memory rows', async () => {
  const f = setup(),
    input = { tool: 'lesson-studio' as const, itemId: f.block.id },
    reserved = await f.send('reserve', {
      ...input,
      name: 'Rascunho do ensaio',
      kind: 'game',
      itemUpdatedAt: new Date().toISOString(),
      bytes: 12,
      baseRevision: 0,
      formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
    })
  if (reserved.status !== 200)
    throw new Error(
      `Fixture reserve refused: ${reserved.status} ${JSON.stringify(await reserved.json())}`,
    )
  expect(reserved.status).toBe(200)
  const receipt = currentOwnedLessonReplySchema('reserve').parse(await reserved.json())
  expect(receipt.request.actor.sessionId).toBe(f.actor.sessionId)
  expect(receipt.generationCreatedAt).toBe('2020-01-01T00:00:00.123456Z')
  expect((await f.send('confirm-prepare', { ...input, revision: 1 })).status).toBe(200)
  // Byte verification is an explicit port fixture here; the browser rehearsal uses the real codec.
  expect(
    (
      await f.send('confirm', {
        ...input,
        revision: 1,
        verifiedPartHashes: [],
        verifiedFormatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      })
    ).status,
  ).toBe(200)
  const downloaded = await f.send('download', input)
  expect(downloaded.status).toBe(200)
  const result = currentOwnedLessonReplySchema('download').parse(await downloaded.json())
  expect(result.result?.storageKey).toContain(f.actor.accountId)
  expect(f.env.creations.rows.size).toBe(1)
})
test('art-slots fixture refuses revoked or replaced SID and a wrong curricular block without effects', async () => {
  const f = setup(),
    metadata = {
      name: 'Own',
      kind: 'game',
      itemUpdatedAt: new Date().toISOString(),
      bytes: 12,
      baseRevision: 0,
    }
  expect(
    (await f.send('reserve', { tool: 'lesson-studio', itemId: randomUUID(), ...metadata })).status,
  ).toBe(404)
  const other = seedSampleCourse(f.env.courses, `unlicensed-${randomUUID()}`, 'published', 'adult')
  const otherBlock = addStudio(f.env, other.lessonIds[0])
  expect(
    (await f.send('reserve', { tool: 'lesson-studio', itemId: otherBlock.id, ...metadata })).status,
  ).toBe(403)
  expect(
    (await f.send('list', { tool: 'lesson-studio' }, { ...f.actor, sessionId: randomUUID() }))
      .status,
  ).toBe(403)
  f.env.currentOwnedFixture.revoke()
  expect((await f.send('list', { tool: 'lesson-studio' })).status).toBe(403)
  expect(
    (await f.send('reserve', { tool: 'lesson-studio', itemId: f.block.id, ...metadata })).status,
  ).toBe(403)
  expect(f.env.creations.rows.size).toBe(0)
})
