import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  canonicalLessonCreationObjectKey,
  LessonCreationRequestSchema,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { buildLessonCreationTicket } from '../../src/domain/creations/lesson-creation-protocol'
import { lessonCreationProtocolFixture } from '../support/lesson-creation-protocol-fixture'

test('Pensa usa um documento v1 e uma intenção privada vinculada à aula', () => {
  const fixture = lessonCreationProtocolFixture('lesson-pensa')
  const ticket = buildLessonCreationTicket(fixture.origin(), 1, [], [], fixture.clock())
  expect(LessonCreationTicketSchema.safeParse(ticket).success).toBe(true)
  expect(ticket).toMatchObject({
    tool: 'lesson-pensa',
    encoding: { kind: 'pensa_board_document' },
    parts: [],
    curriculum: { blockId: fixture.request.blockId },
  })
  expect(ticket.storageKey).toContain('/lesson-pensa/')
  for (const patch of [
    { formatVersion: 2 },
    { encoding: { kind: 'molda_document' } },
    { maxReadFormatVersion: 1 },
    { parts: [{ hash: 'a'.repeat(64), gzipSha256: 'b'.repeat(64), bytes: 10, upload: true }] },
  ])
    expect(LessonCreationRequestSchema.safeParse({ ...fixture.request, ...patch }).success).toBe(
      false,
    )
})

test('a chave não admite outro perfil nem a pasta das ferramentas livres', () => {
  const fixture = lessonCreationProtocolFixture('lesson-pensa')
  expect(() =>
    canonicalLessonCreationObjectKey(
      fixture.source.identity,
      fixture.source.generationCreatedAt,
      creationStorageKey(randomUUID(), 'lesson-pensa', fixture.request.blockId, 1),
    ),
  ).toThrow()
  expect(() =>
    canonicalLessonCreationObjectKey(
      fixture.source.identity,
      fixture.source.generationCreatedAt,
      creationStorageKey(
        fixture.source.identity.kind === 'learner_profile'
          ? fixture.source.identity.profileId
          : fixture.source.identity.accountId,
        'molda',
        fixture.request.blockId,
        1,
      ),
    ),
  ).toThrow()
})
