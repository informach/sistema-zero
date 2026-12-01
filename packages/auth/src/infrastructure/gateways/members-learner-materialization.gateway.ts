import {
  FamilyLearnerMaterializationCommandSchema,
  FamilyLearnerMaterializationReceiptSchema,
} from '@sistemazero/core/profile-admission'
import { z } from 'zod'
import type { LearnerMaterializationGateway } from '../../domain/ports/learner-materialization-gateway.port'

const PendingSchema = z.strictObject({ status: z.literal('not_ready') })
const ConflictSchema = z.object({
  error: z.object({ code: z.literal('LEARNER_PROFILE_CONFLICT') }),
})

/** Compose only after the canonical Members producer has completed its rollout. */
export function createMembersLearnerMaterializationGateway(options: {
  baseUrl: string
  admissionToken: string | undefined
  timeoutMs?: number
  fetchImpl?: typeof fetch
}): LearnerMaterializationGateway {
  const url = new URL('/members/internal/kids-journey/materializations', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL de materialização inválida.')
  const send = options.fetchImpl ?? fetch
  return {
    async materialize(input) {
      const command = FamilyLearnerMaterializationCommandSchema.parse(input),
        custody = command.learner.custody
      if (!options.admissionToken || custody.kind !== 'family_account')
        return { state: 'unavailable' }
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.admissionToken,
          },
          body: JSON.stringify(command),
          signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
        })
        const body: unknown = await response.json()
        if (response.status === 202 && PendingSchema.safeParse(body).success)
          return { state: 'not_ready' }
        if (response.status === 409 && ConflictSchema.safeParse(body).success)
          return { state: 'conflict' }
        if (response.status !== 200) return { state: 'unavailable' }
        const result = FamilyLearnerMaterializationReceiptSchema.safeParse(body)
        if (
          !result.success ||
          result.data.operationId !== command.operationId ||
          result.data.profileId !== command.learner.profileId ||
          result.data.familyId !== custody.familyId ||
          result.data.creatorAccountSnapshotId !== command.creatorAccountSnapshotId
        )
          return { state: 'unavailable' }
        return { state: 'materialized', receipt: result.data }
      } catch {
        return { state: 'unavailable' }
      }
    },
  }
}
