import { canonicalJson } from '@sistemazero/core/creations'
import { hubSubjectSnapshotForIdentity } from '@sistemazero/core/hub-moderation-delivery'
import {
  ShowcasePublicationNotificationSchema,
  showcasePublicationFact,
} from '@sistemazero/core/hub-showcase-delivery'
import {
  type LearningShowcaseSource,
  LearningShowcaseSourceSchema,
} from '@sistemazero/core/learning-identity'
import { AccessUnavailableError } from '../hub-errors'
import type { Thread } from '../thread/thread'

/** Chave de dados estável entre responsáveis e distinta entre conta e perfil. */
export function learningPublicationIdentityKey(authority: LearningPublicationAuthority) {
  const source = LearningShowcaseSourceSchema.parse(authority.source)
  return canonicalJson([
    'learning-publication-identity:v1',
    source.identity,
    source.learnerProfileCreatedAt,
  ])
}
export function learningPublicationOriginAccountId(authority: LearningPublicationAuthority) {
  return learningPublicationOrigin(authority).accountId
}

/** Origin metadata comes from the same validated subject, not from its current guardian. */
export function learningPublicationOrigin(authority: LearningPublicationAuthority): {
  accountId: string
  authorIdentity: 'profile' | 'account'
} {
  const identity = LearningShowcaseSourceSchema.parse(authority.source).identity
  return identity.kind === 'learner_profile'
    ? { accountId: identity.creatorAccountSnapshotId, authorIdentity: 'profile' }
    : { accountId: identity.accountId, authorIdentity: 'account' }
}

/** Prova privada desta requisição. Nunca é autoridade durável de uma fila. */
export interface LearningPublicationAuthority {
  readonly source: LearningShowcaseSource
  readonly transportStartedAt: string
  readonly receivedAt: string
  readonly observedAt: string
  readonly closed: boolean
}

export function captureLearningPublicationAuthority(
  authority: LearningPublicationAuthority,
  expected: { authorId: string; accountId?: string | null; courseId?: string },
  clock: () => Date,
) {
  const captured = structuredClone(authority)
  const parsed = LearningShowcaseSourceSchema.safeParse(captured.source)
  if (!parsed.success) throw new AccessUnavailableError()
  const source = parsed.data,
    actor = source.request.actor,
    authorId = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId,
    accountId = actor.kind === 'learner_profile' ? actor.actor.userId : actor.accountId,
    start = Date.parse(captured.transportStartedAt),
    received = Date.parse(captured.receivedAt),
    checkpoint = Date.parse(captured.observedAt),
    checked = Date.parse(source.checkedAt),
    end = Math.min(Date.parse(source.validUntil), start + 2_000),
    observed = clock().getTime()
  if (
    authorId !== expected.authorId ||
    (expected.accountId !== undefined && accountId !== expected.accountId) ||
    (expected.courseId !== undefined && source.payload.courseId !== expected.courseId) ||
    ![start, received, checkpoint, checked, end, observed].every(Number.isFinite) ||
    captured.closed !== false ||
    received < start ||
    checked > received ||
    checkpoint < received ||
    observed < checkpoint ||
    observed >= end ||
    !source.payload.eligible
  )
    throw new AccessUnavailableError()
  let last = observed,
    closed = false
  const assertCurrent = () => {
    const at = clock().getTime()
    if (closed || !Number.isFinite(at) || at < last || at >= end) {
      closed = true
      throw new AccessUnavailableError()
    }
    last = at
    return at
  }
  return {
    authority: Object.freeze({
      source,
      transportStartedAt: captured.transportStartedAt,
      receivedAt: captured.receivedAt,
      get observedAt() {
        return new Date(last).toISOString()
      },
      get closed() {
        return closed
      },
    }),
    source,
    assertCurrent,
  }
}

/** Called only with the committed thread and its transaction-qualified Members source. */
export function learningPublicationNotification(
  authority: LearningPublicationAuthority,
  thread: Pick<Thread, 'id' | 'authorId' | 'authorAccountId' | 'createdAt'>,
) {
  const source = LearningShowcaseSourceSchema.parse(authority.source)
  const subject = hubSubjectSnapshotForIdentity(source.identity, source.learnerProfileCreatedAt)
  if (
    thread.authorId !== subject.subjectId ||
    thread.authorAccountId !== subject.creatorAccountSnapshotId
  )
    throw new AccessUnavailableError()
  return ShowcasePublicationNotificationSchema.parse({
    userId: subject.subjectId,
    accountId: subject.creatorAccountSnapshotId,
    courseId: source.payload.courseId,
    audience: source.payload.audience,
    publication: showcasePublicationFact({
      protocol: 'hub-showcase-publication-v1',
      threadId: thread.id,
      subject,
      courseId: source.payload.courseId,
      audience: source.payload.audience,
      publishedAt: thread.createdAt.toISOString(),
    }),
  })
}
