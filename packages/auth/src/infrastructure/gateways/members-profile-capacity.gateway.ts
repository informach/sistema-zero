import {
  FamilyProfileReservationCommandSchema,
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
}): ProfileCapacityGateway {
  const doFetch = options.fetchImpl ?? fetch,
    url = new URL('/members/internal/profile-admission/reservations', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de admissão inválida.')
  return {
    async reserve(input) {
      const command = FamilyProfileReservationCommandSchema.parse(input)
      if (!options.admissionToken) return { state: 'unavailable' }
      let response: Response, body: unknown
      try {
        response = await doFetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.admissionToken,
          },
          body: JSON.stringify(command),
          signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
        })
        body = await response.json()
      } catch {
        return { state: 'unavailable' }
      }
      if (
        response.status === 409 &&
        body &&
        typeof body === 'object' &&
        'error' in body &&
        body.error &&
        typeof body.error === 'object' &&
        'code' in body.error
      ) {
        const code = ProfileCapacityConflictCodeSchema.safeParse(body.error.code)
        if (code.success) return { state: 'conflict', code: code.data }
      }
      if (response.status !== 200) return { state: 'unavailable' }
      const receipt = ProfileCapacityReservationSchema.safeParse(body)
      if (
        !receipt.success ||
        receipt.data.operationId !== command.operationId ||
        receipt.data.allocationId !== command.allocationId ||
        receipt.data.profileId !== command.learner.profileId ||
        receipt.data.source.kind !== command.source.kind ||
        receipt.data.source.id !== command.source.id ||
        receipt.data.source.version !== command.source.version ||
        receipt.data.allocationVersion !== 1
      )
        return { state: 'unavailable' }
      return { state: 'reserved', receipt: receipt.data }
    },
  }
}
