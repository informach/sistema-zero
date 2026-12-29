import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DomainError } from '@sistemazero/core/errors'
import { FamilyShowcaseReadContext } from '../../src/domain/showcase/family-showcase-read-context'
import { readFamilyShowcase } from '../../src/infrastructure/persistence/drizzle/family-showcase.reader'
import { generalContentSubjects } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  adultSubject,
  childSubject,
  familyRosterFrame,
  familyShowcaseHubFixture,
} from '../support/family-showcase-v2-fixture'

async function rejection(work: Promise<unknown>) {
  try {
    await work
    return 'success'
  } catch (error) {
    return error instanceof DomainError ? error.code : 'unexpected'
  }
}
const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
let fixture: Awaited<ReturnType<typeof familyShowcaseHubFixture>>
describe.skipIf(!base)('Mural familiar V2: bindings e prazo SQL real', () => {
  beforeAll(async () => {
    if (!base) throw new Error('URL ausente')
    fixture = await familyShowcaseHubFixture(base)
  }, 30000)
  afterAll(async () => {
    await fixture?.close()
  })
  async function context(id: string, subjects = [adultSubject(id)], clock?: () => Date) {
    return FamilyShowcaseReadContext.capture(
      { userId: id, sessionId: randomUUID(), sessionExpiresAt: '2099-01-01T00:00:00.000Z' },
      {
        async read(request) {
          return familyRosterFrame(request, subjects)
        },
      },
      clock,
    )
  }
  test('adulto no Kids e perfil no Adult com UUID igual permanecem sujeitos distintos', async () => {
    const id = randomUUID(),
      a = adultSubject(id),
      p = childSubject(id, randomUUID()),
      adult = await fixture.publish(a, 'kids'),
      child = await fixture.publish(p, 'adult')
    const only = await readFamilyShowcase(fixture.connection.db, await context(id), 48)
    expect(only.items.map((r) => r.threadId)).toEqual([adult])
    expect(only.items[0]?.authorKind).toBe('adult')
    const both = await readFamilyShowcase(fixture.connection.db, await context(id, [a, p]), 48)
    expect(both.items.map((r) => r.threadId)).toEqual([child, adult])
    expect(both.items[0]?.authorKind).toBe('child')
  })
  test('geração divergente e muitos posts alheios não deslocam o válido antes de LIMIT', async () => {
    const id = randomUUID(),
      expected = childSubject(randomUUID(), id),
      other = { ...expected, subjectCreatedAt: '2026-01-01T00:00:00.123457Z' }
    const good = await fixture.publish(expected)
    for (let i = 0; i < 3; i++) await fixture.publish(other)
    const rows = await readFamilyShowcase(
      fixture.connection.db,
      await context(id, [adultSubject(id), expected]),
      1,
    )
    expect(rows.items.map((r) => r.threadId)).toEqual([good])
  })
  test('linha sem binding é pendência explícita; hash inválido nunca é identidade', async () => {
    const id = randomUUID(),
      subject = adultSubject(id),
      row = await fixture.publish(subject, 'adult', false)
    expect(await rejection(readFamilyShowcase(fixture.connection.db, await context(id), 48))).toBe(
      'HUB_SUBJECT_CLASSIFICATION_REQUIRED',
    )
    await fixture.connection.db.insert(generalContentSubjects).values({
      targetKind: 'thread',
      targetId: row,
      ...subject,
      subjectHash: 'a'.repeat(64),
      acceptedAt: new Date(),
    })
    expect(await rejection(readFamilyShowcase(fixture.connection.db, await context(id), 48))).toBe(
      'HUB_SUBJECT_CLASSIFICATION_REQUIRED',
    )
  })
  test('prazo original expira sob lock real sem lista parcial nem SQL no erro', async () => {
    const id = randomUUID()
    await fixture.publish(adultSubject(id))
    const blocker = await fixture.connection.sql.reserve()
    await blocker`begin`
    await blocker`lock hub.threads in access exclusive mode`
    try {
      const ctx = await context(id)
      await expect(readFamilyShowcase(fixture.connection.db, ctx, 48)).rejects.toMatchObject({
        code: 'ACCESS_UNAVAILABLE',
      })
    } finally {
      await blocker`rollback`
      blocker.release()
    }
  }, 5000)
})
