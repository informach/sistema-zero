import 'server-only'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  type LearningDeliveryActor,
  type LearningOwnReadReceipt,
  LearningOwnReadReceiptSchema,
  learningDeliveryAccountActor,
  learningDeliverySubject,
} from '@sistemazero/core/learning-identity'
import { matchLearningDeliveryActor } from '../lib/learning-delivery-actor'
import type { SessionUser } from '../lib/types'
import { capturePrivateReviewReadWindow } from './pinta-lesson-read-view'

/** A fonte do curso deve corresponder ao SID e sujeito originais até a entrega, inclusive em cache. */
export function captureCourseDownloadRead(
  raw: unknown,
  user: SessionUser,
  started: number,
  clock: () => number = Date.now,
  expectedActor?: LearningDeliveryActor,
) {
  const receipt = LearningOwnReadReceiptSchema.parse(raw),
    authority = receipt.authority,
    actor = matchLearningDeliveryActor(user, expectedActor),
    principal = actor ? learningDeliveryAccountActor(actor) : null,
    subject = actor ? learningDeliverySubject(actor) : null,
    sessionKind =
      actor?.kind === 'learner_profile'
        ? 'study'
        : actor?.kind === 'owned_learner_profile'
          ? 'regular_profile'
          : 'regular'
  if (
    !user.sessionExpiresAt ||
    !actor ||
    authority.actor.userId !== principal?.userId ||
    authority.actor.sessionId !== principal?.sessionId ||
    canonicalJson(authority.subject) !== canonicalJson(subject) ||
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
