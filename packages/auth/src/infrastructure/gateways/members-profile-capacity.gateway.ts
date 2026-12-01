import {
  CancelFamilyProfileReservationCommandSchema,
  FamilyProfileReservationCommandSchema,
  ProfileCapacityCancellationSchema,
  ProfileCapacityConflictCodeSchema,
  ProfileCapacityReservationSchema,
} from '@sistemazero/core/profile-admission'
import type { ProfileCapacityGateway } from '../../domain/ports/profile-capacity-gateway.port'

/** Prepared consumer: compose only after the Members producer is actually deployed. */
export function createMembersProfileCapacityGateway(options: {
  baseUrl: string
  admissionToken: string | undefined
  timeoutMs?: number
  fetchImpl?: typeof fetch
  clock?: () => Date
}): ProfileCapacityGateway {
  const doFetch = options.fetchImpl ?? fetch,
    url = new URL('/members/internal/profile-admission/reservations', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de admissão inválida.')
  async function send(target: URL, body: unknown) {
    if (!options.admissionToken) return null
    try {
      const response = await doFetch(target, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.admissionToken },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
      })
      const responseBody: unknown = await response.json()
      return { status: response.status, body: responseBody }
    } catch {
      return null
    }
  }
  function conflict(result: { status: number; body: unknown }) {
    const body = result.body
    if (
      result.status === 409 &&
      body &&
      typeof body === 'object' &&
      'error' in body &&
      body.error &&
      typeof body.error === 'object' &&
      'code' in body.error
    ) {
      const code = ProfileCapacityConflictCodeSchema.safeParse(body.error.code)
      if (code.success) return { state: 'conflict' as const, code: code.data }
    }
    return null
  }
  return {
    async reserve(input) {
      const command = FamilyProfileReservationCommandSchema.parse(input)
      const startedAt = (options.clock?.() ?? new Date()).getTime()
      if (!Number.isFinite(startedAt)) return { state: 'unavailable' }
      const response = await send(url, command)
      if (!response) return { state: 'unavailable' }
      const known = conflict(response)
      if (known) return known
      if (response.status !== 200) return { state: 'unavailable' }
      const receipt = ProfileCapacityReservationSchema.safeParse(response.body)
      const now = (options.clock?.() ?? new Date()).getTime()
      if (
        !receipt.success ||
        receipt.data.operationId !== command.operationId ||
        receipt.data.allocationId !== command.allocationId ||
        receipt.data.profileId !== command.learner.profileId ||
        receipt.data.source.kind !== command.source.kind ||
        receipt.data.source.id !== command.source.id ||
        receipt.data.source.version !== command.source.version ||
        receipt.data.allocationVersion !== 1 ||
        !Number.isFinite(now) ||
        now < startedAt ||
        Date.parse(receipt.data.checkedAt) > now ||
        Date.parse(receipt.data.validUntil) <= now
      )
        return { state: 'unavailable' }
      return { state: 'reserved', receipt: receipt.data }
    },
    async cancel(input) {
      const command = CancelFamilyProfileReservationCommandSchema.parse(input),
        reservation = command.reservation
      const response = await send(new URL(`${url.pathname}/cancel`, url), command)
      if (!response) return { state: 'unavailable' }
      const known = conflict(response)
      if (known?.code === 'PROFILE_RESERVATION_CONFLICT')
        return { state: 'conflict', code: known.code }
      if (response.status !== 200) return { state: 'unavailable' }
      const receipt = ProfileCapacityCancellationSchema.safeParse(response.body)
      if (
        !receipt.success ||
        receipt.data.operationId !== command.operationId ||
        receipt.data.reservationOperationId !== reservation.operationId ||
        receipt.data.allocationId !== reservation.allocationId ||
        receipt.data.profileId !== reservation.learner.profileId ||
        receipt.data.source.kind !== reservation.source.kind ||
        receipt.data.source.id !== reservation.source.id ||
        receipt.data.source.version !== reservation.source.version
      )
        return { state: 'unavailable' }
      return { state: 'cancelled', receipt: receipt.data }
    },
  }
}
