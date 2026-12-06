import 'server-only'
import type { LearningOwnReadReceipt } from '@sistemazero/core/learning-identity'

/** A short response window. Capturing it never authorizes a later confirmation. */
export function captureCurrentOwnedLessonRead(input: {
  receipt: Pick<LearningOwnReadReceipt, 'checkedAt' | 'validUntil'>
  started: number
  monotonicStarted: number
  jwtExpiresAt: string
  clock: () => number
  monotonic: () => number
  assertSession: () => void
}) {
  const { assertSession, clock, monotonic, started, monotonicStarted } = input
  const checkedAt = Date.parse(input.receipt.checkedAt)
  const validUntil = Date.parse(input.receipt.validUntil)
  const jwtExpiresAt = Date.parse(input.jwtExpiresAt)
  const budget = Math.min(2000, validUntil - checkedAt, jwtExpiresAt - checkedAt)
  const deadline = Math.min(input.started + budget, validUntil, jwtExpiresAt)
  let last = started,
    lastMonotonic = monotonicStarted,
    closed = false
  const assertCurrent = () => {
    try {
      assertSession()
    } catch (cause) {
      closed = true
      throw cause
    }
    const now = clock(),
      elapsed = monotonic()
    if (
      closed ||
      !Number.isFinite(started) ||
      !Number.isFinite(monotonicStarted) ||
      !Number.isFinite(deadline) ||
      !Number.isFinite(budget) ||
      !Number.isFinite(checkedAt) ||
      !Number.isFinite(now) ||
      !Number.isFinite(elapsed) ||
      now < last ||
      elapsed < lastMonotonic ||
      checkedAt > now ||
      now >= deadline ||
      elapsed - monotonicStarted >= budget
    ) {
      closed = true
      throw new Error('A leitura atual do rascunho expirou.')
    }
    last = now
    lastMonotonic = elapsed
  }
  assertCurrent()
  return { assertCurrent, deadline }
}
