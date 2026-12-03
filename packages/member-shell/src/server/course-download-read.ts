import 'server-only'
import {
  type LearningOwnReadReceipt,
  LearningOwnReadReceiptSchema,
} from '@sistemazero/core/learning-identity'
import type { SessionUser } from '../lib/types'
import { capturePrivateReviewReadWindow } from './pinta-lesson-read-view'

/** A fonte do curso deve corresponder ao SID e sujeito originais até a entrega, inclusive em cache. */
export function captureCourseDownloadRead(
  raw: unknown,
  user: SessionUser,
  started: number,
  clock: () => number = Date.now,
) {
  const receipt = LearningOwnReadReceiptSchema.parse(raw),
    authority = receipt.authority,
    child = user.kids?.kind === 'student' && !!user.activeProfile,
    actorId = child ? user.activeProfile?.accountId : user.id,
    sessionId = user.kids ? user.kids.sessionId : user.regularSessionId,
    subjectId =
      authority.subject.kind === 'learner_profile'
        ? authority.subject.profileId
        : authority.subject.accountId,
    sessionKind = child ? 'study' : user.kids?.kind === 'parent' ? 'parent' : 'regular'
  if (
    !user.sessionExpiresAt ||
    authority.actor.userId !== actorId ||
    authority.actor.sessionId !== sessionId ||
    subjectId !== user.id ||
    (authority.subject.kind === 'learner_profile') !== child ||
    authority.sessionKind !== sessionKind ||
    Date.parse(authority.jwtExpiresAt) > Date.parse(user.sessionExpiresAt)
  )
    throw Error('A sessão da leitura do material mudou.')
  const window = capturePrivateReviewReadWindow(
    { checkedAt: receipt.checkedAt, validUntil: receipt.validUntil },
    started,
    clock,
  )
  return {
    receipt,
    assertCurrent: window.assertCurrent,
    deadline: Math.min(started + 2000, Date.parse(receipt.validUntil)),
  }
}
export type CourseDownloadRead = { readReceipt: LearningOwnReadReceipt }
