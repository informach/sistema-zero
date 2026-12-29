import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { hubSubjectSnapshotForIdentity } from '../src/hub-moderation-delivery'
import {
  ShowcasePublicationFactSchema,
  ShowcasePublicationNotificationSchema,
  showcasePublicationFact,
} from '../src/hub-showcase-delivery'

test('a notificação sem conta exige o fato publicado, a mesma origem e o hash exato', () => {
  const identity = {
    kind: 'learner_profile' as const,
    profileId: randomUUID(),
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution' as const,
      institutionId: randomUUID(),
      registrationId: randomUUID(),
    },
  }
  const fact = showcasePublicationFact({
    protocol: 'hub-showcase-publication-v1',
    threadId: randomUUID(),
    subject: hubSubjectSnapshotForIdentity(identity, '2026-01-01T00:00:00.123456Z'),
    courseId: randomUUID(),
    audience: 'kids',
    publishedAt: '2026-12-05T12:00:00.000Z',
  })
  const notice = {
    userId: identity.profileId,
    accountId: null,
    courseId: fact.courseId,
    audience: 'kids',
    publication: fact,
  }
  expect(ShowcasePublicationNotificationSchema.safeParse(notice).success).toBe(true)
  expect(
    ShowcasePublicationNotificationSchema.safeParse({ ...notice, publication: undefined }).success,
  ).toBe(false)
  expect(
    ShowcasePublicationNotificationSchema.safeParse({ ...notice, userId: randomUUID() }).success,
  ).toBe(false)
  expect(
    ShowcasePublicationNotificationSchema.safeParse({ ...notice, accountId: randomUUID() }).success,
  ).toBe(false)
  expect(ShowcasePublicationFactSchema.safeParse({ ...fact, courseId: randomUUID() }).success).toBe(
    false,
  )
  expect(
    ShowcasePublicationFactSchema.safeParse({
      ...fact,
      subject: { ...fact.subject, subjectCreatedAt: '2026-01-01T00:00:00.123457Z' },
    }).success,
  ).toBe(false)
  expect(
    ShowcasePublicationNotificationSchema.safeParse({
      userId: randomUUID(),
      accountId: randomUUID(),
      courseId: randomUUID(),
      audience: 'kids',
    }).success,
  ).toBe(true)
})
