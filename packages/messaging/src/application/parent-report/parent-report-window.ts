import type { ParentReportAcceptRequest } from '@sistemazero/core/parent-report-delivery/acceptance'
import { parentReportWeekBounds } from '@sistemazero/core/parent-report-delivery/acceptance'
import {
  ParentReportAcceptanceUnavailableError,
  ParentReportAdmissionClosedError,
} from '../../domain/parent-report/errors'
import type { Clock } from '../../domain/ports/clock.port'
export function assertParentReportAdmission(weekKey: string, clock: Clock) {
  const bounds = parentReportWeekBounds(weekKey),
    at = clock.now().getTime()
  if (!Number.isFinite(at) || at < Date.parse(bounds.from) || at >= Date.parse(bounds.to))
    throw new ParentReportAdmissionClosedError()
  return bounds
}
/** Latch monotônico: nenhum callback pode renovar ou reabrir uma janela vencida. */
export function captureParentReportWindow(
  request: ParentReportAcceptRequest,
  clock: Clock,
  authorityValidUntil = request.window.validUntil,
) {
  const initial = clock.now().getTime(),
    started = Date.parse(request.window.checkedAt)
  const deadline = Math.min(
    Date.parse(request.window.validUntil),
    Date.parse(authorityValidUntil),
    Date.parse(parentReportWeekBounds(request.command.weekKey).to),
  )
  let last = initial,
    closed = false
  const assertCurrent = () => {
    const at = clock.now().getTime()
    if (
      closed ||
      ![at, started, initial, deadline].every(Number.isFinite) ||
      started > initial ||
      at < last ||
      at >= deadline
    ) {
      closed = true
      throw new ParentReportAcceptanceUnavailableError()
    }
    last = at
    return at
  }
  assertCurrent()
  return { deadline, assertCurrent }
}
