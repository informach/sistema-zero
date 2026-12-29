import { DomainError } from '@sistemazero/core/errors'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { captureStaffConversationWindow } from './staff-conversation-authorization'

export class HistoryIdentitySourceUnavailableError extends DomainError {
  readonly code = 'LEARNING_HISTORY_SOURCE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir as fontes de identidade agora. Tente novamente.')
  }
}

/** Captures facts for reviewed migration, never a classification, source repair or learner authority. */
export function captureHistoryIdentitySource(
  input: HistoryIdentityInspection,
  expectedInput: HistoryIdentityInspectionRequest,
  clock: () => Date,
) {
  try {
    const expected = HistoryIdentityInspectionRequestSchema.parse(expectedInput),
      inspection = HistoryIdentityInspectionSchema.parse(input),
      request = inspection.request
    if (
      request.actor.userId !== expected.actor.userId ||
      request.actor.sessionId !== expected.actor.sessionId ||
      request.ids.length !== expected.ids.length ||
      request.ids.some((id, index) => id !== expected.ids[index]) ||
      sha256Hex(canonicalHistoryIdentityRecords(inspection.records)) !== inspection.snapshotHash
    )
      throw new HistoryIdentitySourceUnavailableError()
    const current = captureStaffConversationWindow(inspection.operator, 'manage', clock)
    for (const record of inspection.records) {
      if (record.account) Object.freeze(record.account)
      if (record.profile) Object.freeze(record.profile)
      if (record.creation) Object.freeze(record.creation)
      Object.freeze(record)
    }
    Object.freeze(inspection.records)
    const assertCurrent = () => {
      try {
        return current.assertCurrent()
      } catch {
        throw new HistoryIdentitySourceUnavailableError()
      }
    }
    assertCurrent()
    return { inspection, assertCurrent }
  } catch {
    throw new HistoryIdentitySourceUnavailableError()
  }
}
