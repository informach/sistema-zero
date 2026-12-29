import {
  type FamilyAdmissionView,
  FamilyAdmissionViewSchema,
} from '@sistemazero/core/profile-admission'

export function admissionNeedsFollowUp(state: FamilyAdmissionView['state'] | undefined) {
  return state !== 'admitted' && state !== 'cancelled' && state !== 'needs_action'
}

function pausePoll(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve()
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    signal.addEventListener('abort', finish, { once: true })
  })
}

/** Consulta privada, serial e cancelável; consulta nunca prepara outro perfil. */
export async function pollFamilyAdmission(input: {
  profileId: string
  signal: AbortSignal
  read: (signal: AbortSignal) => Promise<unknown>
  onAdmission: (view: FamilyAdmissionView) => void
  onUnavailable: (cause: unknown) => void
  pause?: (ms: number, signal: AbortSignal) => Promise<void>
}) {
  const { signal } = input
  const pause = input.pause ?? pausePoll
  let failures = 0
  while (!signal.aborted) {
    let view: FamilyAdmissionView | undefined
    try {
      view = FamilyAdmissionViewSchema.parse(await input.read(signal))
      if (view.profileId !== input.profileId) throw new Error('Admissão de outro perfil.')
    } catch (cause) {
      if (signal.aborted) return
      failures++
      input.onUnavailable(cause)
      view = undefined
    }
    if (signal.aborted) return
    if (view) {
      failures = 0
      input.onAdmission(view)
      if (!admissionNeedsFollowUp(view.state)) return
    }
    // Backoff só de leitura: nunca refaz POST nem cria nova intenção.
    await pause(Math.min(2000 * 2 ** Math.min(Math.max(0, failures - 1), 4), 30_000), signal)
  }
}
