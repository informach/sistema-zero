import {
  type LearningStorageContext,
  LearningStorageContextSchema,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

/** A captured identity/window, not a content license. No dependency calls or clock renewal. */
export function captureLearningStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
) {
  const context = LearningStorageContextSchema.parse(contextInput),
    started = clock().getTime()
  const identity = LearningStorageIdentitySchema.parse(
    context.kind === 'adult_account'
      ? { kind: 'adult_account', accountId: context.accountId }
      : context.scope.identity,
  )
  const deadline = Math.min(
    started + 2000,
    context.kind === 'learner_profile' ? Date.parse(context.scope.validUntil) : Infinity,
    context.executionWindow ? Date.parse(context.executionWindow.validUntil) : Infinity,
  )
  if (
    !Number.isFinite(started) ||
    (context.kind === 'learner_profile' && Date.parse(context.scope.checkedAt) > started) ||
    (context.executionWindow && Date.parse(context.executionWindow.checkedAt) > started) ||
    deadline <= started
  )
    throw new LearningIdentityUnavailableError()
  const assertCurrent = () => {
    const end = clock().getTime()
    if (!Number.isFinite(end) || end < started || end >= deadline)
      throw new LearningIdentityUnavailableError()
    return end
  }
  return { context, identity, started: new Date(started), deadline, assertCurrent }
}
