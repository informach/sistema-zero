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
    started = Date.parse(window.openedAt)
  const identity = LearningStorageIdentitySchema.parse(
    context.kind === 'adult_account'
      ? { kind: 'adult_account', accountId: context.accountId }
      : context.scope.identity,
  )
  if (context.kind === 'learner_profile')
    window.narrowFrame({ checkedAt: context.scope.checkedAt, validUntil: context.scope.validUntil })
  if (context.executionWindow) window.narrowFrame(context.executionWindow)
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
