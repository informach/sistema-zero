import { FAMILY_PAUSE_WINDOW_MS } from '@sistemazero/core/family-commerce/pause-return'

export class FamilyPauseReturnUnavailableError extends Error {
  constructor() {
    super('Não foi possível conferir o retorno da família.')
  }
}

/** Orçamento privado, capturado antes de SQL/RPC e apenas estreitado por fontes. */
export function pauseReturnWindow(clock: () => Date) {
  const started = clock().getTime(),
    monotonic = performance.now()
  let deadline = started + FAMILY_PAUSE_WINDOW_MS,
    last = started,
    closed = false
  const remainingMs = () => {
    const now = clock().getTime(),
      elapsed = performance.now() - monotonic
    if (
      closed ||
      !Number.isFinite(now) ||
      !Number.isFinite(deadline) ||
      now < last ||
      now >= deadline ||
      elapsed >= FAMILY_PAUSE_WINDOW_MS
    ) {
      closed = true
      throw new FamilyPauseReturnUnavailableError()
    }
    last = now
    return Math.max(1, Math.floor(Math.min(deadline - now, FAMILY_PAUSE_WINDOW_MS - elapsed)))
  }
  return {
    checkedAt: new Date(started).toISOString(),
    get validUntil() {
      remainingMs()
      return new Date(deadline).toISOString()
    },
    remainingMs,
    assertCurrent() {
      remainingMs()
    },
    clipUntil(instant: string) {
      deadline = Math.min(deadline, Date.parse(instant))
      remainingMs()
    },
    narrow(checkedAt: string, validUntil: string) {
      remainingMs()
      const checked = Date.parse(checkedAt),
        until = Date.parse(validUntil)
      if (
        !Number.isFinite(checked) ||
        !Number.isFinite(until) ||
        checked > last ||
        until <= checked ||
        until - checked > FAMILY_PAUSE_WINDOW_MS
      ) {
        closed = true
        throw new FamilyPauseReturnUnavailableError()
      }
      deadline = Math.min(deadline, until)
      remainingMs()
    },
  }
}
export type PauseReturnWindow = ReturnType<typeof pauseReturnWindow>
