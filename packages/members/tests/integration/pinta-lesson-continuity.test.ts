import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { type PintaLessonDelivery, pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { createLessonAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import type { StudioSubmissionRecord } from '../../src/domain/ports/studio-submission-repository.port'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

function fixture() {
  const context = buildApp()
  const { slug, lessonIds } = seedSampleCourse(context.courses)
  const userId = randomUUID(),
    sibling = randomUUID()
  for (const id of [userId, sibling])
    grantLifetime(context.entitlements, { userId: id, courseRef: slug })
  const [firstId, nextId] = lessonIds
  if (!firstId || !nextId) throw Error('Missing lesson fixture')
  const courseId = context.courses.lessons.find((lesson) => lesson.id === firstId)?.courseId
  if (!courseId) throw Error('Missing course fixture')
  const sourceId = randomUUID(),
    destinationId = randomUUID(),
    studioId = randomUUID()
  const initialAsset = pintaAssetToWire(createLessonAsset('pixel-sprite', 16, 'personagem'))
  context.courses.blocks.push(
    {
      id: sourceId,
      lessonId: firstId,
      kind: 'pinta',
      sortOrder: 30,
      content: {
        kind: 'pinta',
        initialAsset,
        chain: 'personagem',
        artSlot: { name: 'personagem', replaces: 'heroi' },
      },
    },
    {
      id: destinationId,
      lessonId: nextId,
      kind: 'pinta',
      sortOrder: 30,
      content: { kind: 'pinta', initialAsset, chain: 'personagem' },
    },
    {
      id: studioId,
      lessonId: nextId,
      kind: 'studio',
      sortOrder: 40,
      content: {
        kind: 'studio',
        initialProject: { formatVersion: 2, name: 'jogo', files: { 'index.html': '' } },
        artSlots: [{ name: 'personagem', mode: 'replace' }],
      },
    },
  )
  const requestId = randomUUID(),
    copyGeneration = randomUUID()
  const snapshot: PintaLessonDelivery = {
    kind: 'pinta-lesson-delivery',
    version: 1,
    requestId,
    copyGeneration,
    blockRevision: 'r1',
    source: {
      itemId: sourceId,
      revision: 2,
      formatVersion: 8,
      storageKey: pintaLessonDeliveryKey(userId, sourceId, requestId, copyGeneration),
    },
  }
  const row: StudioSubmissionRecord = {
    id: randomUUID(),
    userId,
    subjectKind: 'adult_account',
    accountId: userId,
    blockId: sourceId,
    lessonId: firstId,
    courseId,
    project: snapshot,
    submittedAt: new Date(),
  }
  context.studioSubmissions.submissions.push(row)
  const read = (kind: 'chain' | 'art', id = userId) =>
    context.app.handle(
      new Request(
        'http://localhost/members/lessons/' +
          nextId +
          '/blocks/' +
          (kind === 'chain' ? destinationId + '/pinta-carryover' : studioId + '/art-slots'),
        { headers: { 'x-auth-user-id': id } },
      ),
    )
  return { ...context, read, row, snapshot, sibling, sourceId }
}

for (const kind of ['chain', 'art'] as const) {
  test(
    kind + ': documento nativo usa a entrega do próprio perfil no bloco anterior autorizado',
    async () => {
      const f = fixture()
      const response = await f.read(kind)
      expect(response.status).toBe(200)
      const body = await response.json()
      expect(kind === 'chain' ? body.asset : body.slots[0].asset).toEqual(f.snapshot)
      const other = await (await f.read(kind, f.sibling)).json()
      expect(kind === 'chain' ? other.asset : other.slots[0].asset).toBeNull()
      expect((await f.read(kind, randomUUID())).status).toBe(403)
    },
  )
  test(
    kind +
      ': dono, bloco de origem trocado e formato futuro são recusados sem devolver capacidade privada',
    async () => {
      const f = fixture()
      const wrongBlock = randomUUID()
      for (const project of [
        {
          ...f.snapshot,
          source: {
            ...f.snapshot.source,
            storageKey: pintaLessonDeliveryKey(
              f.sibling,
              f.sourceId,
              f.snapshot.requestId,
              f.snapshot.copyGeneration,
            ),
          },
        },
        {
          ...f.snapshot,
          source: {
            ...f.snapshot.source,
            itemId: wrongBlock,
            storageKey: pintaLessonDeliveryKey(
              f.row.userId,
              wrongBlock,
              f.snapshot.requestId,
              f.snapshot.copyGeneration,
            ),
          },
        },
        { ...f.snapshot, version: 2 },
      ]) {
        f.row.project = project
        const response = await f.read(kind)
        expect(response.status).toBe(400)
        expect(await response.text()).not.toContain('creations/')
        expect(f.row.project).toBe(project)
      }
    },
  )
}
