import {
  type AccountSessionLearningStorageContext,
  type LearningStorageContext,
  LearningStorageContextSchema,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

/** A captured identity/window, not a content license. No dependency calls or clock renewal. */
type CapturedStorageWindow = ReturnType<typeof captureStorageWindow>
export function captureLearningStorageWindow(
  contextInput: AccountSessionLearningStorageContext,
  clock: () => Date,
): Omit<CapturedStorageWindow, 'context'> & { context: AccountSessionLearningStorageContext }
export function captureLearningStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
): CapturedStorageWindow
export function captureLearningStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
) {
  return captureStorageWindow(contextInput, clock)
}
function captureStorageWindow(contextInput: LearningStorageContext, clock: () => Date) {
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
  let last = started,
    closed = false
  const assertCurrent = () => {
    const end = clock().getTime()
    if (closed || !Number.isFinite(end) || end < last || end >= deadline) {
      closed = true
      throw new LearningIdentityUnavailableError()
    }
    last = end
    return end
  }
  const authCreatedAtUTC6 =
    context.kind === 'learner_profile'
      ? 'generationCreatedAt' in context.scope
        ? context.scope.generationCreatedAt
        : context.scope.authCreatedAtUTC6
      : undefined
  return {
    context,
    identity,
    authCreatedAtUTC6,
    started: new Date(started),
    deadline,
    assertCurrent,
  }
}
