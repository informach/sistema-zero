import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { QUALIFICATION_CHECKS } from '@sistemazero/core/editorial'
import { EditorialService } from '../../src/application/editorial/editorial.service'
import { InMemoryEditorialRepository } from '../fakes/editorial-in-memory'

// Serializability is exercised against PostgreSQL in db/editorial-publication-review.test.ts.
test('removing the author invalidates the final review', async () => {
  const service = new EditorialService(new InMemoryEditorialRepository()),
    author = { userId: randomUUID(), name: 'Author fixture', role: 'admin' },
    reviewer = { userId: randomUUID(), name: 'Reviewer fixture', role: 'staff' }
  const item = await service.create(author, {
    kind: 'curso',
    title: 'Author removal fixture',
    author: { userId: author.userId, name: author.name },
  })
  await service.setCheck(reviewer, item.id, 'revisao_final', { done: true })
  const current = await service.get(item.id)
  const changed = await service.update(author, item.id, { version: current.version, author: null })
  expect(changed.checks.some((check) => check.key === 'revisao_final')).toBe(false)
})

test('retargeting cannot carry qualification from a different course', async () => {
  const service = new EditorialService(new InMemoryEditorialRepository()),
    author = { userId: randomUUID(), name: 'Author fixture', role: 'admin' },
    reviewer = { userId: randomUUID(), name: 'Reviewer fixture', role: 'staff' }
  const item = await service.create(author, {
    kind: 'curso',
    title: 'Retarget fixture',
    author: { userId: author.userId, name: author.name },
    target: { kind: 'course', id: randomUUID() },
  })
  for (const check of QUALIFICATION_CHECKS.curso)
    await service.setCheck(check.key === 'revisao_final' ? reviewer : author, item.id, check.key, {
      done: true,
    })
  const current = await service.get(item.id),
    targetId = randomUUID()
  const changed = await service.update(author, item.id, {
    version: current.version,
    target: { kind: 'course', id: targetId },
  })
  expect(changed.checks).toEqual([])
  expect(
    await service.assertReady('course', targetId, { goingLive: true }).then(
      () => null,
      (error: unknown) => error,
    ),
  ).toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
})
