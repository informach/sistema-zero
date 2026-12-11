import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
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
  originalWindow?: AuthorityWindowClock,
): Omit<CapturedStorageWindow, 'context'> & { context: AccountSessionLearningStorageContext }
export function captureLearningStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
  originalWindow?: AuthorityWindowClock,
): CapturedStorageWindow
export function captureLearningStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
  originalWindow?: AuthorityWindowClock,
) {
  return captureStorageWindow(contextInput, clock, originalWindow)
}
function captureStorageWindow(
  contextInput: LearningStorageContext,
  clock: () => Date,
  originalWindow?: AuthorityWindowClock,
) {
  const context = LearningStorageContextSchema.parse(contextInput),
    window =
      originalWindow ??
      createAuthorityWindow({
        clock,
        unavailable: () => new LearningIdentityUnavailableError(),
      }),
    started = Date.parse(window.openedAt),
    observed = window.current().getTime()
  const identity = LearningStorageIdentitySchema.parse(
    context.kind === 'adult_account'
      ? { kind: 'adult_account', accountId: context.accountId }
      : context.scope.identity,
  )
  if (
    (context.kind === 'learner_profile' && Date.parse(context.scope.checkedAt) > observed) ||
    (context.executionWindow && Date.parse(context.executionWindow.checkedAt) > observed)
  )
    throw new LearningIdentityUnavailableError()
  if (context.kind === 'learner_profile') window.narrow(context.scope.validUntil)
  if (context.executionWindow) window.narrow(context.executionWindow.validUntil)
  const authCreatedAtUTC6 =
    context.kind === 'learner_profile'
      ? 'generationCreatedAt' in context.scope
        ? context.scope.generationCreatedAt
        : context.scope.authCreatedAtUTC6
      : undefined
  return {
    authorityWindow: window,
    context,
    identity,
    authCreatedAtUTC6,
    started: new Date(started),
    get deadline() {
      return Date.parse(window.validUntil)
    },
    remainingMs: window.remainingMs,
    restrictUntil: (validUntil: string) => window.narrow(validUntil),
    assertCurrent: () => window.current().getTime(),
  }
}
