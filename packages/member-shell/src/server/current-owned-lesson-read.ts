import 'server-only'
import type { LearningOwnReadReceipt } from '@sistemazero/core/learning-identity'

/** A short response window. Capturing it never authorizes a later confirmation. */
export function captureCurrentOwnedLessonRead(input: {
  receipt: LearningOwnReadReceipt
  started: number
  monotonicStarted: number
  jwtExpiresAt: string
  clock: () => number
  monotonic: () => number
  assertSession: () => void
}) {
  const { assertSession, clock, monotonic, started, monotonicStarted } = input
  const checkedAt = Date.parse(input.receipt.checkedAt)
  const deadline = Math.min(
    input.started + 2000,
    Date.parse(input.receipt.validUntil),
    Date.parse(input.jwtExpiresAt),
  )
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
      !Number.isFinite(checkedAt) ||
      !Number.isFinite(now) ||
      !Number.isFinite(elapsed) ||
      now < last ||
      elapsed < lastMonotonic ||
      checkedAt > now ||
      now >= deadline ||
      elapsed - monotonicStarted >= deadline - started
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
